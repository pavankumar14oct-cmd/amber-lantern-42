import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';

const { Client, seeker, seedJob, staff, start, uploadCv } = await import('../test/harness.js');
const { DB } = await import('../common/tokens.js');

let ctx: Awaited<ReturnType<typeof start>>; let db: Db;
before(async () => {
  ctx = await start(); db = ctx.app.get(DB);
  // A spread of jobs: finance and engineering, in Dubai and Riyadh, posted over the last weeks.
  const day = 86_400_000;
  const mk = (id: string, func: string, city: string, country: string, level: string, ageDays: number, origin = 'ingested') =>
    seedJob(ctx, { id, title: `${func} ${level} ${city}`, func, city, country, level, origin, postedAt: new Date(Date.now() - ageDays * day) });
  for (let i = 0; i < 6; i++) await mk(`fin-dxb-${i}`, 'Finance', 'Dubai', 'AE', 'senior', i);
  for (let i = 0; i < 6; i++) await mk(`eng-ruh-${i}`, 'Engineering', 'Riyadh', 'SA', 'mid', i + 0.5);
  await mk('kc:internal-1', 'Finance', 'Dubai', 'AE', 'senior', 1, 'internal');
});
after(() => ctx.close());

test('the deck needs a signed-in seeker', async () => {
  assert.equal((await new Client(ctx.base).get('/me/discover')).status, 401);
  const st = await staff(ctx);
  assert.equal((await st.get('/me/discover')).status, 403);
});

test('a right swipe without a CV asks for one and records nothing', async () => {
  const s = await seeker(ctx.base);
  const d = await s.get('/me/discover?limit=5');
  assert.equal(d.status, 200);
  assert.equal(d.body.hasCv, false);
  const r = await s.post('/me/discover/swipe', { jobId: 'fin-dxb-0', action: 'like' });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'resume_required');
  const n = await db.execute(sql`select count(*)::int n from job_swipes where user_id=${s.userId}`);
  assert.equal(n.rows[0].n, 0);
});

test('swipes learn: liking finance in Dubai and passing engineering moves finance to the top, with reasons', async () => {
  const s = await seeker(ctx.base);
  assert.equal((await uploadCv(s)).status, 201);
  for (const id of ['fin-dxb-0', 'fin-dxb-1']) {
    const r = await s.post('/me/discover/swipe', { jobId: id, action: 'like' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.ok(r.body.applicationId, 'right swipe applies');
  }
  for (const id of ['eng-ruh-0', 'eng-ruh-1', 'eng-ruh-2']) assert.equal((await s.post('/me/discover/swipe', { jobId: id, action: 'pass' })).status, 200);

  const deck = (await s.get('/me/discover?limit=4')).body;
  const ids = deck.jobs.map((j: { id: string }) => j.id);
  assert.ok(!ids.some((id: string) => ['fin-dxb-0', 'fin-dxb-1', 'eng-ruh-0'].includes(id)), 'swiped jobs never come back');
  assert.match(ids[0], /^(fin-dxb|kc:internal)/, ids.join());
  assert.ok(deck.jobs[0].match > deck.jobs.at(-1).match || deck.jobs.at(-1).id.startsWith('fin'));
  assert.ok(deck.jobs[0].reasons.some((r: { kind: string; from: string }) => r.kind === 'func' && r.from === 'swipes'));
  assert.ok(!JSON.stringify(deck).includes('sourceContacts'));

  const recs = (await s.get('/me/recommendations?limit=3')).body;
  assert.ok(recs.every((j: { func: string }) => j.func === 'Finance'), JSON.stringify(recs.map((j: { id: string }) => j.id)));

  const apps = (await s.get('/me/applications')).body;
  assert.equal(apps.length, 2);
  assert.ok(apps.every((a: { via: string }) => a.via === 'swipe'));

  const taste = (await s.get('/me/discover/preferences')).body;
  assert.equal(taste.likes, 2); assert.equal(taste.passes, 3);
  assert.ok(taste.likesMost.some((x: { kind: string; value: string }) => x.kind === 'func' && x.value === 'Finance'));
  assert.ok(taste.passesMost.some((x: { kind: string; value: string }) => x.kind === 'func' && x.value === 'Engineering'));
});

test('a pass can be undone; a like cannot (withdraw instead); reset forgets swipes but keeps applications', async () => {
  const s = await seeker(ctx.base);
  await uploadCv(s);
  await s.post('/me/discover/swipe', { jobId: 'eng-ruh-3', action: 'pass' });
  await s.post('/me/discover/swipe', { jobId: 'fin-dxb-3', action: 'like' });
  assert.equal((await s.post('/me/discover/undo', { jobId: 'eng-ruh-3' })).status, 200);
  assert.equal((await s.post('/me/discover/undo', { jobId: 'fin-dxb-3' })).status, 404);
  assert.ok((await s.get('/me/discover?limit=30')).body.jobs.some((j: { id: string }) => j.id === 'eng-ruh-3'));
  assert.equal((await s.post('/me/discover/preferences/reset')).status, 200);
  assert.equal((await s.get('/me/discover/preferences')).body.swipes, 0);
  assert.equal((await s.get('/me/applications')).body.length, 1);
  // Swiping right on a job already applied to does not error or duplicate.
  const again = await s.post('/me/discover/swipe', { jobId: 'fin-dxb-3', action: 'like' });
  assert.equal(again.status, 200);
  assert.equal((await s.get('/me/applications')).body.length, 1);
});

test('swipes are per seeker, and a seeker cannot swipe closed jobs', async () => {
  const a = await seeker(ctx.base); const b = await seeker(ctx.base);
  await a.post('/me/discover/swipe', { jobId: 'eng-ruh-4', action: 'pass' });
  assert.ok((await b.get('/me/discover?limit=30')).body.jobs.some((j: { id: string }) => j.id === 'eng-ruh-4'));
  assert.equal((await b.post('/me/discover/undo', { jobId: 'eng-ruh-4' })).status, 404, "cannot undo someone else's swipe");
  await db.execute(sql`update jobs set status='closed' where id='eng-ruh-5'`);
  assert.equal((await a.post('/me/discover/swipe', { jobId: 'eng-ruh-5', action: 'pass' })).status, 404);
});

test("scraped-job swipes land in the staff 'team to apply' queue; jobs posted with us do not", async () => {
  const s = await seeker(ctx.base); await uploadCv(s);
  await s.post('/me/discover/swipe', { jobId: 'eng-ruh-3', action: 'like' });
  await s.post('/me/discover/swipe', { jobId: 'kc:internal-1', action: 'like' });
  const admin = await staff(ctx, 'admin');
  const q = (await admin.get('/staff/applications?queue=team')).body as { via: string; job: { id: string; origin: string }; applicant: { id: string } }[];
  const mine = q.filter((a) => a.applicant.id === s.userId);
  assert.deepEqual(mine.map((a) => a.job.id), ['eng-ruh-3']);
  assert.equal(mine[0].via, 'swipe');
  assert.equal(mine[0].job.origin, 'ingested');
});

test('match list: only roles at or above the minimum, best first, with every score for live counts, and filters apply', async () => {
  assert.equal((await new Client(ctx.base).get('/me/matches')).status, 401);
  const s = await seeker(ctx.base);
  for (const id of ['fin-dxb-0', 'fin-dxb-1']) await s.post('/me/discover/swipe', { jobId: id, action: 'pass' });
  for (const id of ['eng-ruh-3', 'eng-ruh-4']) await s.post('/me/discover/swipe', { jobId: id, action: 'pass' });
  await db.execute(sql`update job_swipes set action='like' where user_id=${s.userId} and job_id like 'eng-%'`);
  const all = (await s.get('/me/matches?min=0&pageSize=50')).body;
  assert.ok(all.total > 4 && all.scores.length === all.total, JSON.stringify([all.total, all.scores.length]));
  const top = all.items[0].match, low = Math.min(...all.scores);
  assert.ok(top > low, 'scores spread');
  const r = await s.get(`/me/matches?min=${top}`);
  assert.equal(r.status, 200);
  assert.ok(r.body.items.length > 0 && r.body.items.every((j: { match: number }) => j.match >= top));
  assert.equal(r.body.total, all.scores.filter((x: number) => x >= top).length);
  const f = (await s.get('/me/matches?min=0&country=AE')).body;
  assert.ok(f.items.every((j: { country: string }) => j.country === 'AE'));
  assert.equal((await s.get('/me/matches?min=120')).status, 400);
});

test('chosen job areas and countries decide what is shown: several areas at once, nothing from outside, everywhere the deck feeds', async () => {
  const s = await seeker(ctx.base); await uploadCv(s);
  await seedJob(ctx, { id: 'tech-1', title: 'Cloud Engineer', func: 'Technology', city: 'Dubai', country: 'AE', level: 'mid' });
  await seedJob(ctx, { id: 'nurse-1', title: 'Staff Nurse', func: 'Healthcare', city: 'Dubai', country: 'AE', level: 'mid' });
  const areas = async (path = '/me/discover?limit=30') => { const b = (await s.get(path)).body; return [...new Set((b.jobs ?? b).map((j: { func: string }) => j.func))].sort(); };
  assert.ok((await areas()).length > 2, 'nothing chosen: everything');
  let p = (await s.patch('/me/profile', { funcs: ['Technology'] })).body;
  assert.deepEqual(p.funcs, ['Technology']); assert.equal(p.func, 'Technology');
  assert.deepEqual(await areas(), ['Technology']);
  assert.deepEqual(await areas('/me/recommendations?limit=10'), ['Technology']);
  p = (await s.patch('/me/profile', { funcs: ['Technology', 'Engineering', 'Technology'] })).body;
  assert.deepEqual(p.funcs, ['Technology', 'Engineering']);
  assert.deepEqual(await areas(), ['Engineering', 'Technology']);
  await s.patch('/me/profile', { targetCountries: ['AE'] });
  assert.deepEqual(await areas(), ['Technology'], 'the engineering roles are in Saudi Arabia');
  const r = await s.post('/me/discover/auto-apply', { min: 0 });
  assert.deepEqual(r.body.applied, ['tech-1'], 'apply to all never leaves the chosen areas');
  p = (await s.patch('/me/profile', { func: 'Finance' })).body;
  assert.deepEqual(p.funcs, ['Finance'], 'the older single field still works');
});

test('deck min filter and auto-apply: only roles at or above the bar, applied like a right swipe; needs a CV and a real bar', async () => {
  const s = await seeker(ctx.base);
  assert.equal((await s.post('/me/discover/auto-apply', { min: 80 })).status, 409, 'no CV yet');
  assert.equal((await uploadCv(s)).status, 201);
  assert.equal((await s.post('/me/discover/auto-apply', { min: 120 })).status, 400, 'bad bar');
  const full = (await s.get('/me/discover?limit=30')).body;
  assert.ok(full.scores.length >= full.jobs.length);
  const bar = full.scores.slice().sort((a: number, b: number) => b - a)[2];
  const d = (await s.get(`/me/discover?limit=30&min=${bar}`)).body;
  assert.ok(d.jobs.length >= 1 && d.jobs.every((j: { match: number }) => j.match >= bar));
  const r = await s.post('/me/discover/auto-apply', { min: bar });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.count, d.jobs.length);
  const apps = (await s.get('/me/applications')).body;
  for (const id of r.body.applied) assert.ok(apps.some((a: { job: { id: string } }) => a.job.id === id));
  const after = (await s.get(`/me/discover?limit=30&min=${bar}`)).body;
  assert.ok(!after.jobs.some((j: { id: string }) => r.body.applied.includes(j.id)), 'applied roles leave the queue');
  // Apply to all is not a choice about each role: it does not teach the deck, so nothing new jumps over the bar.
  const taste = (await s.get('/me/discover/preferences')).body;
  assert.equal(taste.likes, 0, JSON.stringify(taste));
  const before = new Set(d.jobs.map((j: { id: string }) => j.id));
  assert.ok(after.jobs.every((j: { id: string }) => before.has(j.id)) && after.jobs.length === 0, JSON.stringify(after.jobs.map((j: { title: string; match: number }) => [j.title, j.match])));
});
