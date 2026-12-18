import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';

// A stand-in for Google: a token endpoint that returns an ID token we sign, and the matching public keys.
const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
let nextClaims: Record<string, unknown> = {};
let lastTokenRequest: URLSearchParams | null = null;
let badSignature = false;
const google: Server = createServer(async (req, res) => {
  if (req.url === '/jwks') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ keys: [jwk] })); }
  if (req.url === '/token' && req.method === 'POST') {
    let b = ''; for await (const c of req) b += c;
    lastTokenRequest = new URLSearchParams(b);
    const key = badSignature ? (await generateKeyPair('RS256')).privateKey : privateKey;
    const idToken = await new SignJWT({ email_verified: true, ...nextClaims }).setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer('https://accounts.google.com').setAudience('test-client.apps.googleusercontent.com').setIssuedAt().setExpirationTime('5m').sign(key);
    res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ id_token: idToken, access_token: 'x' }));
  }
  res.statusCode = 404; res.end();
});
await new Promise<void>((r) => google.listen(0, '127.0.0.1', r));
const g = `http://127.0.0.1:${(google.address() as { port: number }).port}`;
Object.assign(process.env, {
  GOOGLE_CLIENT_ID: 'test-client.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'secret',
  GOOGLE_AUTH_URL: `${g}/auth`, GOOGLE_TOKEN_URL: `${g}/token`, GOOGLE_JWKS_URL: `${g}/jwks`,
});
const { resetConfigForTests } = await import('../config.js'); resetConfigForTests();
const { Client, seeker, staff, start } = await import('../test/harness.js');
const { DB } = await import('../common/tokens.js');

let ctx: Awaited<ReturnType<typeof start>>; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); });
after(async () => { await ctx.close(); google.closeAllConnections(); google.close(); for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_AUTH_URL', 'GOOGLE_TOKEN_URL', 'GOOGLE_JWKS_URL']) delete process.env[k]; resetConfigForTests(); });

/** Runs the browser side: start, "consent" at Google, come back to the callback with the same cookie. */
async function viaGoogle(claims: Record<string, unknown>, opts: { next?: string; tamperState?: boolean; nonce?: string } = {}) {
  const r1 = await fetch(`${ctx.base}/auth/google?locale=en&next=${encodeURIComponent(opts.next ?? '/dashboard/navigator')}`, { redirect: 'manual' });
  assert.equal(r1.status, 302);
  const to = new URL(r1.headers.get('location')!);
  assert.equal(to.origin + to.pathname, `${g}/auth`);
  assert.equal(to.searchParams.get('code_challenge_method'), 'S256');
  const cookie = r1.headers.get('set-cookie')!.split(';')[0];
  nextClaims = { nonce: opts.nonce ?? to.searchParams.get('nonce'), ...claims };
  const state = opts.tamperState ? 'forged' : to.searchParams.get('state')!;
  const r2 = await fetch(`${ctx.base}/auth/google/callback?code=abc&state=${state}`, { redirect: 'manual', headers: { cookie } });
  const session = (r2.headers.getSetCookie?.() ?? []).find((c) => c.startsWith('kc_session='));
  const c = new Client(ctx.base); if (session) c.cookie = session.split(';')[0];
  return { location: r2.headers.get('location') ?? '', session: !!session, client: c, status: r2.status, verifier: to.searchParams.get('code_challenge') };
}

test('the site can ask whether Google sign-in is on', async () => {
  assert.deepEqual((await new Client(ctx.base).get('/auth/providers')).body, { google: true });
});

test('a new Google user gets a verified seeker account with consents recorded', async () => {
  const r = await viaGoogle({ sub: 'g-1001', email: 'Noor.Hassan@Gmail.com', name: 'Noor Hassan' });
  assert.equal(r.status, 302);
  assert.ok(r.session, r.location);
  assert.match(r.location, /\/en\/dashboard\?welcome=1$/);
  assert.ok(lastTokenRequest?.get('code_verifier'), 'PKCE verifier sent to Google');
  const me = (await r.client.get('/auth/me')).body;
  assert.equal(me.email, 'noor.hassan@gmail.com'); assert.equal(me.fullName, 'Noor Hassan'); assert.equal(me.emailVerified, true); assert.equal(me.role, 'seeker');
  const consents = await db.execute(sql`select count(*)::int n from consent_records c join users u on u.id=c.user_id where u.email='noor.hassan@gmail.com'`);
  assert.equal(consents.rows[0].n, 2);
  // Second time: same account, goes to where they were heading.
  const again = await viaGoogle({ sub: 'g-1001', email: 'noor.hassan@gmail.com' });
  assert.match(again.location, /\/en\/dashboard\/navigator$/);
  assert.equal((await db.execute(sql`select count(*)::int n from users where email='noor.hassan@gmail.com'`)).rows[0].n, 1);
});

test('an existing email account is linked, not duplicated', async () => {
  const s = await seeker(ctx.base, 'omar.k@example.com');
  const r = await viaGoogle({ sub: 'g-2002', email: 'omar.k@example.com' });
  assert.ok(r.session);
  assert.equal((await r.client.get('/auth/me')).body.id, s.userId);
  // A different Google account claiming the same email later is refused.
  const other = await viaGoogle({ sub: 'g-9999', email: 'omar.k@example.com' });
  assert.equal(other.session, false);
  assert.match(other.location, /sign-in\?error=google_other_account/);
});

test('staff accounts cannot use Google; they keep password + email code', async () => {
  const st = await staff(ctx);
  const r = await viaGoogle({ sub: 'g-3003', email: st.email });
  assert.equal(r.session, false);
  assert.match(r.location, /error=google_staff/);
});

test('forged state, wrong nonce, unverified email and a bad signature are all refused', async () => {
  assert.match((await viaGoogle({ sub: 'g-4', email: 'a@example.com' }, { tamperState: true })).location, /error=google_state/);
  assert.match((await viaGoogle({ sub: 'g-4', email: 'a@example.com' }, { nonce: 'other' })).location, /error=google_state/);
  assert.match((await viaGoogle({ sub: 'g-4', email: 'a@example.com', email_verified: false })).location, /error=google_email_unverified/);
  badSignature = true;
  try { assert.match((await viaGoogle({ sub: 'g-4', email: 'a@example.com' })).location, /error=google_failed/); } finally { badSignature = false; }
  assert.equal((await db.execute(sql`select count(*)::int n from users where email='a@example.com'`)).rows[0].n, 0);
  // No cookie at all (callback opened in another browser).
  const r = await fetch(`${ctx.base}/auth/google/callback?code=abc&state=x`, { redirect: 'manual' });
  assert.match(r.headers.get('location')!, /error=google_state/);
});

test('the redirect after sign-in cannot leave the site', async () => {
  for (const next of ['//evil.com', 'https://evil.com', '/\\evil.com']) {
    const r = await viaGoogle({ sub: 'g-1001', email: 'noor.hassan@gmail.com' }, { next });
    assert.match(r.location, /^http:\/\/localhost:3000\/en\/dashboard$/, `${next} -> ${r.location}`);
  }
});
