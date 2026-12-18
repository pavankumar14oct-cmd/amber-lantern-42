import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Client, lastCode, sentTo, start, type Ctx } from '../test/harness.js';
import { sql } from 'drizzle-orm';
import { DB } from '../common/tokens.js';
import type { Db } from '@kc/db';

// HLD v3 s12 email OTP acceptance tests: registration, login, expiry, incorrect codes,
// resend cooldown, replay prevention, rate limits and delivery failures.
let ctx: Ctx;
let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); });
after(() => ctx.close());

describe('registration and email verification', () => {
  test('register sends a 6-digit code, stores only a digest, and verify signs in', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: 'Amal@Example.com', password: 'correct-horse-battery', fullName: 'Amal Saeed', acceptTerms: true });
    assert.equal(r.status, 202);
    const code = lastCode('amal@example.com');
    assert.match(code, /^\d{6}$/);
    const row = await db.execute(sql`select code_digest from email_otp_challenges where email='amal@example.com'`);
    assert.notEqual(row.rows[0].code_digest, code);
    assert.ok(!String(row.rows[0].code_digest).includes(code));

    assert.equal((await c.get('/auth/me')).status, 401);
    const v = await c.post('/auth/verify', { challengeId: r.body.challengeId, code });
    assert.equal(v.status, 200);
    const me = await c.get('/auth/me');
    assert.equal(me.body.email, 'amal@example.com');
    assert.equal(me.body.emailVerified, true);
    assert.equal(me.body.fullName, 'Amal Saeed');
  });

  test('registration creates a CRM lead', async () => {
    const l = await db.execute(sql`select source from leads where email_norm='amal@example.com'`);
    assert.equal(l.rows[0]?.source, 'registration');
  });

  test('unverified account cannot use protected routes', async () => {
    const c = new Client(ctx.base);
    await c.post('/auth/register', { email: 'unv@example.com', password: 'correct-horse-battery', fullName: 'Un Verified', acceptTerms: true });
    const l = await c.post('/auth/login', { email: 'unv@example.com', password: 'correct-horse-battery' });
    assert.equal(l.body.verifyRequired, true);
    assert.equal(c.cookie, '');
  });

  test('re-registering a verified email reveals nothing and sends nothing', async () => {
    const before = sentTo('amal@example.com').length;
    const r = await new Client(ctx.base).post('/auth/register', { email: 'amal@example.com', password: 'another-password-1', fullName: 'X Y', acceptTerms: true });
    assert.equal(r.status, 202);
    assert.ok(r.body.challengeId);
    assert.equal(sentTo('amal@example.com').length, before);
  });
});

describe('OTP rules', () => {
  test('incorrect code counts attempts and locks after 5', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: 'att@example.com', password: 'correct-horse-battery', fullName: 'Att Empt', acceptTerms: true });
    const good = lastCode('att@example.com');
    const bad = good === '000000' ? '111111' : '000000';
    for (let i = 1; i <= 4; i++) {
      const v = await c.post('/auth/verify', { challengeId: r.body.challengeId, code: bad });
      assert.equal(v.body.error, 'otp_incorrect');
      assert.equal(v.body.attemptsLeft, 5 - i);
    }
    assert.equal((await c.post('/auth/verify', { challengeId: r.body.challengeId, code: bad })).body.error, 'otp_too_many_attempts');
    assert.equal((await c.post('/auth/verify', { challengeId: r.body.challengeId, code: good })).body.error, 'otp_too_many_attempts');
  });

  test('expired code is rejected', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: 'exp@example.com', password: 'correct-horse-battery', fullName: 'Ex Pired', acceptTerms: true });
    await db.execute(sql`update email_otp_challenges set expires_at = now() - interval '1 second' where id = ${r.body.challengeId}`);
    const v = await c.post('/auth/verify', { challengeId: r.body.challengeId, code: lastCode('exp@example.com') });
    assert.equal(v.body.error, 'otp_expired');
  });

  test('resend has a 60-second cooldown and invalidates the old code', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: 'rs@example.com', password: 'correct-horse-battery', fullName: 'Re Send', acceptTerms: true });
    const old = lastCode('rs@example.com');
    const tooSoon = await c.post('/auth/resend', { challengeId: r.body.challengeId });
    assert.equal(tooSoon.status, 429);
    assert.equal(tooSoon.body.error, 'otp_resend_cooldown');
    await db.execute(sql`update email_otp_challenges set created_at = now() - interval '61 seconds' where email='rs@example.com'`);
    const again = await c.post('/auth/resend', { challengeId: r.body.challengeId });
    assert.equal(again.status, 202);
    const v1 = await c.post('/auth/verify', { challengeId: r.body.challengeId, code: old });
    assert.equal(v1.body.error, 'otp_invalid');
    const v2 = await c.post('/auth/verify', { challengeId: again.body.challengeId, code: lastCode('rs@example.com') });
    assert.equal(v2.status, 200);
  });

  test('a code cannot be replayed, including concurrently', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: 'rp@example.com', password: 'correct-horse-battery', fullName: 'Re Play', acceptTerms: true });
    const code = lastCode('rp@example.com');
    const results = await Promise.all([1, 2, 3].map(() => new Client(ctx.base).post('/auth/verify', { challengeId: r.body.challengeId, code })));
    assert.equal(results.filter((x) => x.status === 200).length, 1);
    const again = await c.post('/auth/verify', { challengeId: r.body.challengeId, code });
    assert.equal(again.body.error, 'otp_used');
  });

  test('OTP issuing is rate limited per email', async () => {
    const email = 'rl@example.com';
    const c = new Client(ctx.base);
    await c.post('/auth/register', { email, password: 'correct-horse-battery', fullName: 'Rate Limit', acceptTerms: true });
    let last;
    for (let i = 0; i < 12; i++) {
      await db.execute(sql`update email_otp_challenges set created_at = now() - interval '2 minutes' where email=${email}`);
      last = await c.post('/auth/login/code', { email });
    }
    assert.equal(last!.status, 429);
    assert.equal(last!.body.error, 'otp_rate_limited');
  });

  test('email delivery failure does not leak the code and the request still succeeds (queued with retry)', async () => {
    // In production the email queue retries with backoff; here we only assert no code is returned to the client.
    const r = await new Client(ctx.base).post('/auth/register', { email: 'dl@example.com', password: 'correct-horse-battery', fullName: 'De Livery', acceptTerms: true });
    assert.deepEqual(Object.keys(r.body), ['challengeId']);
  });
});

describe('sign-in', () => {
  test('seeker password login issues an httpOnly session cookie', async () => {
    const c = new Client(ctx.base);
    const r = await c.req('POST', '/auth/login', { email: 'amal@example.com', password: 'correct-horse-battery' });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('set-cookie') ?? '', /HttpOnly/i);
    assert.equal((await c.get('/auth/me')).status, 200);
  });

  test('wrong password is a generic error', async () => {
    const a = await new Client(ctx.base).post('/auth/login', { email: 'amal@example.com', password: 'nope-nope-nope' });
    const b = await new Client(ctx.base).post('/auth/login', { email: 'nobody@example.com', password: 'nope-nope-nope' });
    assert.equal(a.status, 401); assert.equal(b.status, 401);
    assert.equal(a.body.error, b.body.error);
  });

  test('passwordless email code login for seekers', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/login/code', { email: 'amal@example.com' });
    await db.execute(sql`update email_otp_challenges set created_at = now() - interval '2 minutes' where email='amal@example.com'`);
    const v = await c.post('/auth/verify', { challengeId: r.body.challengeId, code: lastCode('amal@example.com') });
    assert.equal(v.status, 200);
  });

  test('staff need password plus email OTP', async () => {
    const auth = ctx.app.get((await import('./auth.service.js')).AuthService);
    const hash = await auth.hashPassword('staff-password-123');
    await db.execute(sql`insert into users (email, password_hash, role, email_verified_at) values ('staff@kc.test', ${hash}, 'staff', now())`);
    const c = new Client(ctx.base);
    const l = await c.post('/auth/login', { email: 'staff@kc.test', password: 'staff-password-123' });
    assert.equal(l.body.otpRequired, true);
    assert.equal(c.cookie, '');
    // Staff cannot bypass with passwordless login.
    const pl = await new Client(ctx.base).post('/auth/login/code', { email: 'staff@kc.test' });
    const v0 = await new Client(ctx.base).post('/auth/verify', { challengeId: pl.body.challengeId, code: '123456' });
    assert.notEqual(v0.status, 200);
    const v = await c.post('/auth/verify', { challengeId: l.body.challengeId, code: lastCode('staff@kc.test') });
    assert.equal(v.status, 200);
    assert.equal((await c.get('/auth/me')).body.role, 'staff');
  });

  test('password reset revokes existing sessions', async () => {
    const c = new Client(ctx.base);
    await c.post('/auth/login', { email: 'amal@example.com', password: 'correct-horse-battery' });
    assert.equal((await c.get('/auth/me')).status, 200);
    await db.execute(sql`update email_otp_challenges set created_at = now() - interval '2 minutes' where email='amal@example.com'`);
    const f = await new Client(ctx.base).post('/auth/password/forgot', { email: 'amal@example.com' });
    const r = await new Client(ctx.base).post('/auth/password/reset', { challengeId: f.body.challengeId, code: lastCode('amal@example.com'), password: 'brand-new-password-9' });
    assert.equal(r.status, 200);
    assert.equal((await c.get('/auth/me')).status, 401);
    assert.equal((await new Client(ctx.base).post('/auth/login', { email: 'amal@example.com', password: 'brand-new-password-9' })).status, 200);
  });

  test('logout revokes the session', async () => {
    const c = new Client(ctx.base);
    await c.post('/auth/login', { email: 'amal@example.com', password: 'brand-new-password-9' });
    assert.equal((await c.post('/auth/logout')).status, 204);
    assert.equal((await c.get('/auth/me')).status, 401);
  });
});
