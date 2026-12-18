import { Inject, Injectable } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { eq, or } from 'drizzle-orm';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { consentRecords, seekerProfiles, users, type Db } from '@kc/db';
import { config } from '../config.js';
import { AuditService } from '../common/audit.service.js';
import { hmac, normEmail, randomToken } from '../common/crypto.js';
import { AppError } from '../common/errors.js';
import { OutboxService } from '../common/outbox.service.js';
import { DB } from '../common/tokens.js';
import { AuthService, TERMS_VERSION } from './auth.service.js';

export const OAUTH_COOKIE = 'kc_oauth';
interface Flow { state: string; verifier: string; nonce: string; next: string; locale: 'en' | 'ar'; exp: number }

/** Only same-site paths, so the redirect after sign-in can't be pointed at another site. */
export const safeNext = (n: unknown) => (typeof n === 'string' && /^\/(?!\/)[\w\-./?=&%]*$/.test(n) && !n.includes('\\') ? n : '/dashboard');

/**
 * Sign in with Google: authorisation code flow with PKCE, state and nonce, and the ID token checked against
 * Google's published keys. Seekers only: staff and admin accounts keep password + email code.
 */
@Injectable()
export class GoogleAuthService {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;
  constructor(@Inject(DB) private db: Db, private auth: AuthService, private audit: AuditService, private outbox: OutboxService) {}

  enabled() { return !!(config().GOOGLE_CLIENT_ID && config().GOOGLE_CLIENT_SECRET); }
  private redirectUri() { return `${process.env.API_PUBLIC_URL ?? ''}/auth/google/callback`; }

  private seal(f: Flow) { const b = Buffer.from(JSON.stringify(f)).toString('base64url'); return `${b}.${hmac(config().SESSION_SECRET, `oauth:${b}`)}`; }
  private open(v: string | undefined): Flow | null {
    if (!v) return null;
    const [b, sig] = v.split('.');
    const want = hmac(config().SESSION_SECRET, `oauth:${b}`);
    if (!sig || sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
    const f = JSON.parse(Buffer.from(b, 'base64url').toString()) as Flow;
    return f.exp > Date.now() ? f : null;
  }

  /** Returns the Google URL to send the browser to, and the sealed cookie that ties the callback to this browser. */
  start(next: unknown, locale: unknown) {
    if (!this.enabled()) throw new AppError('google_not_configured', 404);
    const f: Flow = { state: randomToken(16), verifier: randomToken(48), nonce: randomToken(16), next: safeNext(next), locale: locale === 'ar' ? 'ar' : 'en', exp: Date.now() + 10 * 60_000 };
    const challenge = createHash('sha256').update(f.verifier).digest('base64url');
    const u = new URL(config().GOOGLE_AUTH_URL);
    Object.entries({
      client_id: config().GOOGLE_CLIENT_ID!, redirect_uri: this.redirectUri(), response_type: 'code', scope: 'openid email profile',
      state: f.state, nonce: f.nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account', hl: f.locale,
    }).forEach(([k, v]) => u.searchParams.set(k, v));
    return { url: u.toString(), cookie: this.seal(f), maxAgeMs: 10 * 60_000 };
  }

  /** Completes the flow. Returns the session and where to send the browser, or an error code for the sign-in page. */
  async callback(q: { code?: string; state?: string; error?: string }, cookie: string | undefined, ip: string | null, userAgent?: string) {
    const f = this.open(cookie);
    const fail = (error: string) => ({ error, next: f?.next ?? '/dashboard', locale: f?.locale ?? 'en' as const });
    if (q.error) return fail('google_cancelled');
    if (!f || !q.state || q.state !== f.state || !q.code) return fail('google_state');
    let claims: { sub: string; email?: string; email_verified?: boolean; name?: string; nonce?: string };
    try {
      const res = await fetch(config().GOOGLE_TOKEN_URL, {
        method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: q.code, client_id: config().GOOGLE_CLIENT_ID!, client_secret: config().GOOGLE_CLIENT_SECRET!, redirect_uri: this.redirectUri(), grant_type: 'authorization_code', code_verifier: f.verifier }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return fail('google_failed');
      const tok = (await res.json()) as { id_token?: string };
      if (!tok.id_token) return fail('google_failed');
      this.jwks ??= createRemoteJWKSet(new URL(config().GOOGLE_JWKS_URL));
      const iss = config().GOOGLE_ISSUER;
      const { payload } = await jwtVerify(tok.id_token, this.jwks, { audience: config().GOOGLE_CLIENT_ID!, issuer: [iss, iss.replace(/^https:\/\//, '')] });
      claims = payload as typeof claims;
    } catch { return fail('google_failed'); }
    if (claims.nonce !== f.nonce) return fail('google_state');
    if (!claims.email || claims.email_verified !== true) return fail('google_email_unverified');
    const r = await this.signIn({ sub: claims.sub, email: claims.email, name: claims.name, locale: f.locale, ip });
    if ('error' in r) return fail(r.error);
    return { session: await this.auth.createSession(r.userId, 'seeker', ip, userAgent), next: f.next, locale: f.locale, created: r.created };
  }

  /** Finds the seeker by Google id or verified email (linking the two), or creates the account. */
  async signIn(i: { sub: string; email: string; name?: string; locale: 'en' | 'ar'; ip: string | null }): Promise<{ userId: string; created: boolean } | { error: string }> {
    const email = normEmail(i.email);
    const found = await this.db.select().from(users).where(or(eq(users.googleSub, i.sub), eq(users.email, email)));
    const u = found.find((x) => x.googleSub === i.sub) ?? found.find((x) => x.email === email);
    if (u) {
      if (u.role !== 'seeker') return { error: 'google_staff' };
      if (u.status !== 'active') return { error: 'account_suspended' };
      if (u.googleSub && u.googleSub !== i.sub) return { error: 'google_other_account' };
      // Google has verified this address, which proves inbox control as our email code would.
      await this.db.update(users).set({ googleSub: i.sub, emailVerifiedAt: u.emailVerifiedAt ?? new Date() }).where(eq(users.id, u.id));
      if (!u.googleSub) await this.audit.log({ actorId: u.id, action: 'auth.google_linked', entity: 'user', entityId: u.id, ip: i.ip });
      return { userId: u.id, created: false };
    }
    const fullName = (i.name ?? '').trim().slice(0, 120) || email.split('@')[0];
    const userId = await this.db.transaction(async (tx) => {
      const [n] = await tx.insert(users).values({ email, googleSub: i.sub, role: 'seeker', locale: i.locale, emailVerifiedAt: new Date() }).returning({ id: users.id });
      await tx.insert(seekerProfiles).values({ userId: n.id, fullName });
      // The Google button sits under "By continuing you agree to the Terms and Privacy Policy".
      await tx.insert(consentRecords).values([
        { userId: n.id, kind: 'terms', granted: true, version: TERMS_VERSION, ip: i.ip },
        { userId: n.id, kind: 'privacy', granted: true, version: TERMS_VERSION, ip: i.ip },
      ]);
      await this.outbox.add(tx, 'crm.lead', { userId: n.id, email, name: fullName, source: 'registration' });
      return n.id;
    });
    await this.outbox.kick();
    await this.audit.log({ actorId: userId, action: 'auth.google_registered', entity: 'user', entityId: userId, ip: i.ip });
    return { userId, created: true };
  }
}
