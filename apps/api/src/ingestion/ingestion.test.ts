import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';

process.env.KC_OFFLINE = '1';
process.env.KC_SOURCES = fileURLToPath(new URL('../../../../packages/pipeline/config/sources.demo.json', import.meta.url));
const { Client, staff, start } = await import('../test/harness.js');
const { DB } = await import('../common/tokens.js');
const { IngestionService } = await import('./ingestion.service.js');

let ctx: Awaited<ReturnType<typeof start>>; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); await ctx.app.get(IngestionService).bootstrap(); });
after(() => ctx.close());

test('unapproved sources are never collected', async () => {
  const admin = await staff(ctx, 'admin');
  const list = await admin.get('/admin/sources');
  assert.ok(list.body.length >= 6);
  assert.ok(list.body.every((s: { approvedAt: unknown }) => !s.approvedAt));
  await assert.rejects(ctx.app.get(IngestionService).runOne('gh-falconridge'), /source_not_approved/);
});

test('approved sources ingest into Postgres, publish live jobs and hide confidential employers', async () => {
  const admin = await staff(ctx, 'admin');
  const sources = (await admin.get('/admin/sources')).body as { id: string }[];
  for (const s of sources) assert.equal((await admin.post(`/admin/sources/${s.id}/approval`, { approved: true })).status, 200);
  for (const s of sources) await admin.post(`/admin/sources/${s.id}/run`);
  const counts = await db.execute(sql`select status, count(*)::int n from jobs group by status`);
  const by = Object.fromEntries(counts.rows.map((r) => [r.status, r.n]));
  assert.ok(by.live >= 3, JSON.stringify(by));
  assert.ok((by.duplicate ?? 0) >= 1, 'cross-source duplicate detected');
  const pub = await new Client(ctx.base).get('/jobs?pageSize=50');
  assert.equal(pub.body.total, by.live);
  const confId = (await db.execute(sql`select id from jobs where source_id='sr-oasis' and status='live' limit 1`)).rows[0].id as string;
  const conf = await new Client(ctx.base).get(`/jobs/${confId}`);
  assert.equal(conf.body.employer, 'Confidential employer');
  assert.ok(!/oasis/i.test(JSON.stringify(conf.body)));
  const runs = await admin.get('/admin/sources');
  assert.ok(runs.body.every((s: { lastRun: unknown }) => s.lastRun));
  const audit = await db.execute(sql`select count(*)::int n from audit_logs where action='source.approve'`);
  assert.equal(audit.rows[0].n, sources.length);
});

test('a second run updates rather than duplicates, and staff cannot approve sources', async () => {
  const before = await db.execute(sql`select count(*)::int n from jobs`);
  await ctx.app.get(IngestionService).runOne('gh-falconridge');
  const afterRun = await db.execute(sql`select count(*)::int n from jobs`);
  assert.equal(afterRun.rows[0].n, before.rows[0].n);
  const st = await staff(ctx);
  assert.equal((await st.post('/admin/sources/gh-falconridge/approval', { approved: false })).status, 403);
});
