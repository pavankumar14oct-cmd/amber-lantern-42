import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'drizzle-orm';
import { aiRequests, type Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { EntitlementsService } from '../commerce/entitlements.service.js';
import { seedJob, seeker, sentTo, staff, start, uploadCv, type Ctx } from '../test/harness.js';
import { StubProvider } from './provider.js';

let ctx: Ctx; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); });
after(() => ctx.close());

async function readySeeker(consent = true) {
  const s = await seeker(ctx.base);
  const up = await uploadCv(s);
  if (consent) await s.req('PUT', '/me/consents/ai_processing', { granted: true });
  return Object.assign(s, { resumeId: up.body.id as string });
}
const grant = (userId: string, quota = 1) => ctx.app.get(EntitlementsService).grant(userId, { userId, kind: 'ai_cv_tailoring', quotaTotal: quota, reason: 'test' }, null);
const quotaUsed = async (userId: string) => Number((await db.execute<{ u: number }>(sql`select coalesce(sum(quota_used),0)::int u from entitlements where user_id=${userId}`)).rows[0].u);

describe('AI CV services', () => {
  test('consent is required before any CV is sent to a model', async () => {
    const s = await readySeeker(false);
    const r = await s.post('/me/ai/requests', { kind: 'summary', resumeId: s.resumeId });
    assert.equal(r.status, 403);
    assert.equal(r.body.error, 'consent_required:ai_processing');
  });

  test('tailoring needs a paid entitlement; success saves a version, notifies and emails', async () => {
    const s = await readySeeker();
    const job = await seedJob(ctx);
    const no = await s.post('/me/ai/requests', { kind: 'tailor_cv', resumeId: s.resumeId, jobId: job.id });
    assert.equal(no.status, 403);
    assert.equal(no.body.error, 'entitlement_required:ai_cv_tailoring');
    await grant(s.userId, 2);
    const r = await s.post('/me/ai/requests', { kind: 'tailor_cv', resumeId: s.resumeId, jobId: job.id });
    assert.equal(r.status, 202);
    assert.equal(r.body.input.entitlementId, undefined, 'internal ids are not exposed');
    const g = await s.get(`/me/ai/requests/${r.body.id}`);
    assert.equal(g.body.status, 'succeeded');
    assert.ok(g.body.result.content.headline.includes('Layla Haddad'));
    assert.equal(await quotaUsed(s.userId), 1);
    assert.ok(sentTo(s.email).some((m) => m.tags?.template === 'ai_ready'));
    const n = await db.execute(sql`select kind from notifications where user_id=${s.userId}`);
    assert.equal(n.rows[0].kind, 'ai_ready');
    // other seekers cannot read it
    const other = await readySeeker();
    assert.equal((await other.get(`/me/ai/requests/${r.body.id}`)).status, 404);
  });

  test('output that invents an employer is rejected and the credit is refunded', async () => {
    const s = await readySeeker();
    const job = await seedJob(ctx);
    await grant(s.userId, 1);
    StubProvider.invent = true;
    try {
      const r = await s.post('/me/ai/requests', { kind: 'tailor_cv', resumeId: s.resumeId, jobId: job.id });
      const g = await s.get(`/me/ai/requests/${r.body.id}`);
      assert.equal(g.body.status, 'rejected');
      assert.equal(g.body.result, null);
    } finally { StubProvider.invent = false; }
    assert.equal(await quotaUsed(s.userId), 0, 'refunded');
    const again = await s.post('/me/ai/requests', { kind: 'tailor_cv', resumeId: s.resumeId, jobId: job.id });
    assert.equal(again.status, 202, 'credit usable again');
  });

  test('free summaries and cover emails are limited to 10 a day', async () => {
    const s = await readySeeker();
    const job = await seedJob(ctx);
    for (let i = 0; i < 10; i++) {
      const r = await s.post('/me/ai/requests', { kind: i % 2 ? 'summary' : 'cover_email', resumeId: s.resumeId, jobId: job.id });
      assert.equal(r.status, 202);
    }
    const r = await s.post('/me/ai/requests', { kind: 'summary', resumeId: s.resumeId });
    assert.equal(r.status, 429);
    assert.equal((await s.get('/me/ai/requests')).body.length, 10);
  });

  test('resume ownership and job existence are checked', async () => {
    const a = await readySeeker(); const b = await readySeeker();
    assert.equal((await b.post('/me/ai/requests', { kind: 'summary', resumeId: a.resumeId })).status, 404);
    assert.equal((await a.post('/me/ai/requests', { kind: 'cover_email', resumeId: a.resumeId, jobId: 'nope' })).status, 404);
    assert.equal((await a.post('/me/ai/requests', { kind: 'tailor_cv', resumeId: a.resumeId })).status, 400);
  });

  test('admin usage report; monthly cap stops new requests', async () => {
    const admin = await staff(ctx, 'admin');
    const u = await admin.get('/admin/ai/usage');
    assert.equal(u.status, 200);
    assert.ok(u.body.rows.length > 0);
    const s = await readySeeker();
    assert.equal((await s.get('/admin/ai/usage')).status, 403);
    await db.insert(aiRequests).values({ userId: s.userId, kind: 'summary', provider: 'stub', model: 'stub', promptVersion: 'x', input: {}, status: 'succeeded', costMicroUsd: 1_000_000_000 } as never);
    const r = await s.post('/me/ai/requests', { kind: 'summary', resumeId: s.resumeId });
    assert.equal(r.status, 503);
    assert.equal(r.body.error, 'ai_monthly_cap_reached');
  });
});
