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
const { RewriteService, checkRewrite } = await import('./rewrite.service.js');
const { StubProvider } = await import('../ai/provider.js');

let ctx: Awaited<ReturnType<typeof start>>; let db: Db;
const row = async (id: string) => (await db.execute(sql`select * from jobs where id=${id}`)).rows[0];
let gradId: string;

before(async () => {
  ctx = await start(); db = ctx.app.get(DB);
  const ing = ctx.app.get(IngestionService); await ing.bootstrap();
  const admin = await staff(ctx, 'admin');
  const sources = (await admin.get('/admin/sources')).body as { id: string }[];
  for (const s of sources) await admin.post(`/admin/sources/${s.id}/approval`, { approved: true });
  for (const s of sources) await ing.runOne(s.id);
  gradId = (await db.execute(sql`select id from jobs where source_id='gh-falconridge' and title ilike '%accountant%' limit 1`)).rows[0].id as string;
});
after(() => ctx.close());

test('scraped contacts are stored for staff, and never published', async () => {
  const j = await row(gradId);
  const c = j.source_contacts as { emails: string[]; phones: string[] };
  assert.deepEqual(c.emails, ['hr.team@gmail.com']);
  assert.ok(c.phones.some((p) => p.replace(/\D/g, '').endsWith('551234567')));
  assert.ok(!/gmail|551234567/.test(String(j.description_source)), 'source text kept for staff has contacts removed');
  const anon = new Client(ctx.base);
  const one = JSON.stringify((await anon.get(`/jobs/${gradId}`)).body);
  const list = JSON.stringify((await anon.get('/jobs?pageSize=50')).body);
  for (const body of [one, list]) {
    assert.ok(!/gmail|551234567|source_?contacts|description_?source|rewrite/i.test(body), body.slice(0, 300));
  }
  const st = await staff(ctx);
  const sj = (await st.get(`/staff/jobs/${gradId}`)).body;
  assert.deepEqual(sj.sourceContacts.emails, ['hr.team@gmail.com']);
  assert.equal((await anon.get(`/staff/jobs/${gradId}`)).status, 401);
});

const aiCalls = async () => (await db.execute(sql`select count(*)::int n from ai_requests where kind='job_rewrite'`)).rows[0].n as number;

test('new scraped ads are rewritten in English and Arabic straight after ingestion, with the AI cost logged', async () => {
  const j = await row(gradId);
  assert.match(String(j.description), /^Overview/);
  assert.match(String(j.description_ar), /^نظرة عامة/);
  assert.ok(j.rewrite_hash && j.rewritten_at && !j.rewrite_error);
  assert.notEqual(j.description, j.description_source);
  const pub = (await new Client(ctx.base).get(`/jobs/${gradId}`)).body;
  assert.match(pub.description, /^Overview/);
  const live = await db.execute(sql`select count(*)::int n from jobs where origin='ingested' and status in ('live','held') and rewrite_error is null and rewrite_hash is null`);
  assert.equal(live.rows[0].n, 0, 'every live scraped job was rewritten');
  const logs = await db.execute(sql`select count(*)::int n, sum(input_tokens)::int t from ai_requests where kind='job_rewrite' and status='succeeded' and user_id is null`);
  assert.ok((logs.rows[0].n as number) >= 3 && (logs.rows[0].t as number) > 0);
  // Nothing left to do: another sweep makes no AI calls.
  const n = await aiCalls();
  assert.equal((await ctx.app.get(RewriteService).sweep(100)).rewritten, 0);
  assert.equal(await aiCalls(), n);
});

test('re-scraping unchanged text keeps the rewrite; changed text is rewritten again', async () => {
  const ing = ctx.app.get(IngestionService);
  const n = await aiCalls();
  const first = await row(gradId);
  await ing.runOne('gh-falconridge');
  assert.equal(await aiCalls(), n, 'no AI call for unchanged ads');
  assert.equal((await row(gradId)).description, first.description);
  // Simulate the employer editing the ad on their site: the stored source differs from the next scrape.
  await db.execute(sql`update jobs set description_source = description_source || ' x' where id=${gradId}`);
  await ing.runOne('gh-falconridge');
  const j = await row(gradId);
  assert.equal(await aiCalls(), n + 1);
  assert.match(String(j.description), /^Overview/);
  assert.ok(new Date(String(j.rewritten_at)) > new Date(String(first.rewritten_at)));
});

test('a rewrite that invents facts is rejected and the employer text stays', async () => {
  await db.execute(sql`update jobs set rewrite_hash=null, rewrite_error=null where id=${gradId}`);
  const before = await row(gradId);
  StubProvider.invent = true;
  try { await ctx.app.get(RewriteService).sweep(100); } finally { StubProvider.invent = false; }
  const j = await row(gradId);
  assert.match(String(j.rewrite_error), /new_numbers:.*99999/);
  assert.equal(j.description, before.description);
  // Rejected jobs wait a day before another try.
  assert.equal((await ctx.app.get(RewriteService).sweep(100)).rewritten, 0);
});

test('checks catch contacts, confidential names and gutted rewrites', () => {
  const src = 'Lead a team of 25 at Oasis Foods. '.repeat(20);
  const ok = { employer: 'Oasis Foods', confidential: true, extra: '' };
  assert.equal(checkRewrite({ en: 'Lead a team of 25 at the company. '.repeat(10), ar: '' }, src, ok), null);
  assert.equal(checkRewrite({ en: 'Lead a team of 25. Email jobs@x.com', ar: '' }, src, ok), 'en_contact_details');
  assert.equal(checkRewrite({ en: 'Lead a team. '.repeat(10), ar: 'تواصل عبر واتساب' }, src, ok), 'ar_contact_details');
  assert.equal(checkRewrite({ en: 'Lead a team at Oasis Foods. '.repeat(10), ar: '' }, src, ok), 'en_names_confidential_employer');
  assert.equal(checkRewrite({ en: 'Lead a team.', ar: '' }, src, ok), 'en_too_short');
  assert.equal(checkRewrite({ en: 'Lead a team of ٢٥. '.repeat(10), ar: '' }, src, ok), null, 'Arabic digits count as the same number');
});

test('the daily limit stops the sweep', async () => {
  process.env.AI_REWRITE_PER_DAY = '1';
  const { resetConfigForTests } = await import('../config.js');
  resetConfigForTests();
  try {
    await db.execute(sql`update jobs set rewrite_hash=null, rewrite_error=null where origin='ingested'`);
    const r = await ctx.app.get(RewriteService).sweep(100);
    assert.equal(r.rewritten, 0);
    assert.equal(r.stopped, 'daily_limit');
  } finally { delete process.env.AI_REWRITE_PER_DAY; resetConfigForTests(); }
});
