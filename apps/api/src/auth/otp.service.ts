import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { emailOtpChallenges, type Db } from '@kc/db';
import { config, OTP } from '../config.js';
import { hmac, numericCode, safeEqualHex } from '../common/crypto.js';
import { AppError, tooMany } from '../common/errors.js';
import { RateLimiter } from '../common/rate-limit.js';
import { DB } from '../common/tokens.js';
import { EmailService } from '../email/email.service.js';
import type { Locale } from '../email/templates.js';

export type OtpPurpose = 'verify_email' | 'login' | 'staff_login' | 'password_reset';
export interface OtpResult { challengeId: string; userId: string | null; email: string; purpose: OtpPurpose }

/**
 * Email OTP (HLD v3 s10). Purpose-bound, single-use, 6 digits, 5-minute expiry, 5 attempts,
 * 60-second resend cooldown, old codes invalidated on resend, rate-limited by account and IP.
 * Only a keyed digest is stored. Codes are never logged.
 */
@Injectable()
export class OtpService {
  constructor(@Inject(DB) private db: Db, private email: EmailService, private rl: RateLimiter) {}

  private digest(challengeId: string, code: string) { return hmac(config().OTP_PEPPER, `${challengeId}:${code}`); }

  async issue(p: { email: string; userId: string | null; purpose: OtpPurpose; locale: Locale; ip: string | null }): Promise<string> {
    await this.rl.enforce(`otp:email:${p.email}`, OTP.perEmailPerHour, 3600, 'otp_rate_limited');
    if (p.ip) await this.rl.enforce(`otp:ip:${p.ip}`, OTP.perIpPerHour, 3600, 'otp_rate_limited');

    const [last] = await this.db.select({ createdAt: emailOtpChallenges.createdAt }).from(emailOtpChallenges)
      .where(and(eq(emailOtpChallenges.email, p.email), eq(emailOtpChallenges.purpose, p.purpose)))
      .orderBy(desc(emailOtpChallenges.createdAt)).limit(1);
    if (last) {
      const wait = OTP.resendCooldownMs - (Date.now() - last.createdAt.getTime());
      if (wait > 0) throw tooMany('otp_resend_cooldown', Math.ceil(wait / 1000));
    }

    const code = numericCode(OTP.length);
    const id = crypto.randomUUID();
    await this.db.transaction(async (tx) => {
      // Invalidate every earlier open code for this email + purpose.
      await tx.update(emailOtpChallenges).set({ invalidatedAt: new Date() })
        .where(and(eq(emailOtpChallenges.email, p.email), eq(emailOtpChallenges.purpose, p.purpose), isNull(emailOtpChallenges.consumedAt), isNull(emailOtpChallenges.invalidatedAt)));
      await tx.insert(emailOtpChallenges).values({
        id, userId: p.userId, email: p.email, purpose: p.purpose, codeDigest: this.digest(id, code),
        expiresAt: new Date(Date.now() + OTP.ttlMs), maxAttempts: OTP.maxAttempts, ip: p.ip,
      });
    });
    await this.email.sendTemplate(p.email, 'otp', p.locale, { code, purpose: p.purpose }, `otp-${id}`);
    return id;
  }

  /** Issue a code, or hand back the still-open challenge if one was sent inside the cooldown window. */
  async issueOrReuse(p: { email: string; userId: string | null; purpose: OtpPurpose; locale: Locale; ip: string | null }): Promise<string> {
    const [open] = await this.db.select({ id: emailOtpChallenges.id, createdAt: emailOtpChallenges.createdAt }).from(emailOtpChallenges)
      .where(and(eq(emailOtpChallenges.email, p.email), eq(emailOtpChallenges.purpose, p.purpose), isNull(emailOtpChallenges.consumedAt),
        isNull(emailOtpChallenges.invalidatedAt), gt(emailOtpChallenges.expiresAt, new Date())))
      .orderBy(desc(emailOtpChallenges.createdAt)).limit(1);
    if (open && Date.now() - open.createdAt.getTime() < OTP.resendCooldownMs) return open.id;
    return this.issue(p);
  }

  /** Re-send for an existing challenge: same cooldown, issues a fresh code and kills the old one. */
  async resend(challengeId: string, locale: Locale, ip: string | null): Promise<string> {
    const [c] = await this.db.select().from(emailOtpChallenges).where(eq(emailOtpChallenges.id, challengeId)).limit(1);
    if (!c || c.consumedAt) throw new AppError('otp_invalid');
    return this.issue({ email: c.email, userId: c.userId, purpose: c.purpose, locale, ip });
  }

  /** Check digest, expiry and attempts, and consume atomically. */
  async verify(challengeId: string, code: string, expected: OtpPurpose[]): Promise<OtpResult> {
    if (!/^\d{6}$/.test(code)) throw new AppError('otp_invalid');
    // Count the attempt first, in the same statement that checks the challenge is still usable.
    const rows = await this.db.update(emailOtpChallenges).set({ attempts: sql`${emailOtpChallenges.attempts} + 1` })
      .where(and(eq(emailOtpChallenges.id, challengeId), isNull(emailOtpChallenges.consumedAt), isNull(emailOtpChallenges.invalidatedAt),
        gt(emailOtpChallenges.expiresAt, new Date()), sql`${emailOtpChallenges.attempts} < ${emailOtpChallenges.maxAttempts}`))
      .returning();
    const c = rows[0];
    if (!c) {
      const [x] = await this.db.select().from(emailOtpChallenges).where(eq(emailOtpChallenges.id, challengeId)).limit(1);
      if (!x) throw new AppError('otp_invalid');
      if (x.consumedAt) throw new AppError('otp_used');
      if (x.expiresAt <= new Date()) throw new AppError('otp_expired');
      if (x.attempts >= x.maxAttempts) throw new AppError('otp_too_many_attempts');
      throw new AppError('otp_invalid'); // superseded by a newer code
    }
    if (!expected.includes(c.purpose)) throw new AppError('otp_invalid');
    if (!safeEqualHex(c.codeDigest, this.digest(c.id, code))) {
      throw new AppError(c.attempts >= c.maxAttempts ? 'otp_too_many_attempts' : 'otp_incorrect', 400, { attemptsLeft: Math.max(c.maxAttempts - c.attempts, 0) });
    }
    const consumed = await this.db.update(emailOtpChallenges).set({ consumedAt: new Date() })
      .where(and(eq(emailOtpChallenges.id, c.id), isNull(emailOtpChallenges.consumedAt))).returning({ id: emailOtpChallenges.id });
    if (!consumed.length) throw new AppError('otp_used'); // lost a race with a concurrent verify (replay)
    return { challengeId: c.id, userId: c.userId, email: c.email, purpose: c.purpose };
  }
}
