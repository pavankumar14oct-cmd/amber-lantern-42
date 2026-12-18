import { Inject, Injectable } from '@nestjs/common';
import argon2 from 'argon2';
import { and, eq, isNull } from 'drizzle-orm';
import { consentRecords, seekerProfiles, sessions, users, type Db } from '@kc/db';
import { SESSION } from '../config.js';
import { normEmail, randomToken, sha256 } from '../common/crypto.js';
import { AppError } from '../common/errors.js';
import { AuditService } from '../common/audit.service.js';
import { OutboxService } from '../common/outbox.service.js';
import { RateLimiter } from '../common/rate-limit.js';
import { DB } from '../common/tokens.js';
import type { Locale } from '../email/templates.js';
import { OtpService } from './otp.service.js';

const ARGON = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const; // OWASP 2024 baseline
export const TERMS_VERSION = '2026-12';
const isStaff = (role: string) => role === 'staff' || role === 'admin';
// Constant-time-ish failure path: verify against a dummy hash when the user does not exist.
let DUMMY_HASH: Promise<string> | undefined;

export interface SessionOut { token: string; expiresAt: Date; user: { id: string; email: string; role: string } }

@Injectable()
export class AuthService {
  constructor(@Inject(DB) private db: Db, private otp: OtpService, private rl: RateLimiter, private audit: AuditService, private outbox: OutboxService) {}

  hashPassword(p: string) { return argon2.hash(p, ARGON); }

  async register(i: { email: string; password: string; fullName: string; locale: Locale; ip: string | null }) {
    const email = normEmail(i.email);
    const [existing] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      // No account enumeration: an unverified account gets a fresh code, a verified one gets nothing.
      if (!existing.emailVerifiedAt) return { challengeId: await this.otp.issueOrReuse({ email, userId: existing.id, purpose: 'verify_email', locale: i.locale, ip: i.ip }) };
      return { challengeId: crypto.randomUUID() };
    }
    const passwordHash = await this.hashPassword(i.password);
    const userId = await this.db.transaction(async (tx) => {
      const [u] = await tx.insert(users).values({ email, passwordHash, locale: i.locale, role: 'seeker' }).returning({ id: users.id });
      await tx.insert(seekerProfiles).values({ userId: u.id, fullName: i.fullName.trim() });
      await tx.insert(consentRecords).values([
        { userId: u.id, kind: 'terms', granted: true, version: TERMS_VERSION, ip: i.ip },
        { userId: u.id, kind: 'privacy', granted: true, version: TERMS_VERSION, ip: i.ip },
      ]);
      await this.outbox.add(tx, 'crm.lead', { userId: u.id, email, name: i.fullName, source: 'registration' });
      return u.id;
    });
    await this.outbox.kick();
    return { challengeId: await this.otp.issue({ email, userId, purpose: 'verify_email', locale: i.locale, ip: i.ip }) };
  }

  /** Password sign-in. Staff always need a second factor by email OTP (HLD s10). */
  async login(i: { email: string; password: string; ip: string | null; userAgent?: string }) {
    const email = normEmail(i.email);
    await this.rl.enforce(`login:email:${email}`, 10, 900, 'login_rate_limited');
    if (i.ip) await this.rl.enforce(`login:ip:${i.ip}`, 50, 900, 'login_rate_limited');
    const [u] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    const ok = u?.passwordHash ? await argon2.verify(u.passwordHash, i.password) : (await argon2.verify(await (DUMMY_HASH ??= this.hashPassword('dummy-password')), i.password), false);
    if (!u || !ok || u.status !== 'active') {
      if (u) await this.audit.log({ actorId: u.id, action: 'auth.login_failed', entity: 'user', entityId: u.id, ip: i.ip });
      throw new AppError('invalid_credentials', 401);
    }
    if (!u.emailVerifiedAt) return { verifyRequired: true, challengeId: await this.otp.issueOrReuse({ email, userId: u.id, purpose: 'verify_email', locale: u.locale as Locale, ip: i.ip }) };
    if (isStaff(u.role)) return { otpRequired: true, challengeId: await this.otp.issue({ email, userId: u.id, purpose: 'staff_login', locale: u.locale as Locale, ip: i.ip }) };
    return { session: await this.createSession(u.id, u.role, i.ip, i.userAgent) };
  }

  /** Passwordless seeker sign-in by email code. Staff must use password + OTP. */
  async requestLoginCode(i: { email: string; locale: Locale; ip: string | null }) {
    const email = normEmail(i.email);
    const [u] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!u || u.status !== 'active' || isStaff(u.role)) return { challengeId: crypto.randomUUID() }; // no enumeration
    const purpose = u.emailVerifiedAt ? 'login' : 'verify_email';
    return { challengeId: await this.otp.issue({ email, userId: u.id, purpose, locale: u.locale as Locale, ip: i.ip }) };
  }

  async verifyCode(i: { challengeId: string; code: string; ip: string | null; userAgent?: string }) {
    const r = await this.otp.verify(i.challengeId, i.code, ['verify_email', 'login', 'staff_login']);
    const [u] = await this.db.select().from(users).where(eq(users.id, r.userId!)).limit(1);
    if (!u || u.status !== 'active') throw new AppError('otp_invalid');
    if (r.purpose === 'verify_email' && !u.emailVerifiedAt) {
      await this.db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, u.id));
      await this.audit.log({ actorId: u.id, action: 'auth.email_verified', entity: 'user', entityId: u.id, ip: i.ip });
      // A staff account verifying its email still needs the staff login step.
      if (isStaff(u.role)) return { verified: true, otpRequired: true, challengeId: await this.otp.issue({ email: u.email, userId: u.id, purpose: 'staff_login', locale: u.locale as Locale, ip: i.ip }) };
    }
    if (r.purpose === 'login' && isStaff(u.role)) throw new AppError('otp_invalid');
    return { session: await this.createSession(u.id, u.role, i.ip, i.userAgent) };
  }

  async forgotPassword(i: { email: string; locale: Locale; ip: string | null }) {
    const email = normEmail(i.email);
    const [u] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!u || u.status !== 'active') return { challengeId: crypto.randomUUID() };
    return { challengeId: await this.otp.issue({ email, userId: u.id, purpose: 'password_reset', locale: u.locale as Locale, ip: i.ip }) };
  }

  async resetPassword(i: { challengeId: string; code: string; password: string; ip: string | null }) {
    const r = await this.otp.verify(i.challengeId, i.code, ['password_reset']);
    const hash = await this.hashPassword(i.password);
    await this.db.transaction(async (tx) => {
      // Reset proves inbox control, so it also verifies the email. All sessions are revoked.
      const [u] = await tx.select({ v: users.emailVerifiedAt }).from(users).where(eq(users.id, r.userId!));
      await tx.update(users).set({ passwordHash: hash, failedLogins: 0, emailVerifiedAt: u?.v ?? new Date() }).where(eq(users.id, r.userId!));
      await tx.update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.userId, r.userId!), isNull(sessions.revokedAt)));
    });
    await this.audit.log({ actorId: r.userId, action: 'auth.password_reset', entity: 'user', entityId: r.userId, ip: i.ip });
    return { ok: true };
  }

  async createSession(userId: string, role: string, ip: string | null, userAgent?: string): Promise<SessionOut> {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + (isStaff(role) ? SESSION.staffTtlMs : SESSION.seekerTtlMs));
    await this.db.insert(sessions).values({ userId, tokenHash: sha256(token), ip, userAgent: userAgent?.slice(0, 300), expiresAt });
    const [u] = await this.db.update(users).set({ lastLoginAt: new Date(), failedLogins: 0 }).where(eq(users.id, userId)).returning({ id: users.id, email: users.email, role: users.role });
    await this.audit.log({ actorId: userId, action: 'auth.session_created', entity: 'user', entityId: userId, ip });
    return { token, expiresAt, user: u };
  }

  async logout(sessionId: string) {
    await this.db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, sessionId));
  }
}
