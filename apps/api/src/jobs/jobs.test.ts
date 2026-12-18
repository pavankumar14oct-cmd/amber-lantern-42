import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { Client, seedJob, seeker, staff, start, uploadCv, type Ctx } from '../test/harness.js';

let ctx: Ctx; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); });
after(() => ctx.close());

describe('profile and CV', () => {
  test('profile update, CV upload, text extraction and signed download', async () => {
    const s = await seeker(ctx.base);
    const p = await s.patch('/me/profile', { headline: 'Senior Finance Manager', yearsExperience: 9, level: 'senior', targetCountries: ['AE', 'SA'], locale: 'ar' });
    assert.equal(p.status, 200);
    assert.deepEqual(p.body.targetCountries, ['AE', 'SA']);
    const bad = await s.patch('/me/profile', { targetCountries: ['IN'] });
    assert.equal(bad.status, 400);

    const up = await uploadCv(s);
    assert.equal(up.status, 201);
    const list = await s.get('/me/resumes');
    assert.equal(list.body[0].scanStatus, 'clean');
    assert.equal(list.body[0].hasText, true);
    assert.equal((await s.get('/me/profile')).body.defaultResumeId, up.body.id);
    const dl = await s.get(`/me/resumes/${up.body.id}/download`);
    assert.equal(dl.status, 200);
    const file = await fetch(ctx.base + dl.body.url.replace(/^https?:\/\/[^/]+(\/api)?/, ''));
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('cache-control'), 'private, no-store');
    const audit = await db.execute(sql`select count(*)::int n from audit_logs where action='resume.download'`);
    assert.equal(audit.rows[0].n, 1);
  });

  test('non-PDF/DOCX uploads are rejected by content, not by name', async () => {
    const s = await seeker(ctx.base);
    const fd = new FormData();
    fd.append('file', new Blob([Buffer.from('MZ\x90\x00 not a cv')], { type: 'application/pdf' }), 'cv.pdf');
    const r = await s.req('POST', '/me/resumes', fd);
    assert.equal(r.status, 415);
  });

  test('a seeker cannot read another seeker\'s CV', async () => {
    const a = await seeker(ctx.base); const b = await seeker(ctx.base);
    const up = await uploadCv(a);
    assert.equal((await b.get(`/me/resumes/${up.body.id}/download`)).status, 404);
  });
});

describe('job search', () => {
  before(async () => {
    await seedJob(ctx, { id: 'gh:1', title: 'Senior Software Engineer', func: 'Technology', industry: 'Technology', city: 'Riyadh', country: 'SA', level: 'senior', salaryMonthlyMin: 30000, salaryMonthlyMax: 40000, salaryCurrency: 'SAR' });
    await seedJob(ctx, { id: 'gh:2', title: 'Staff Nurse ICU', func: 'Healthcare', industry: 'Healthcare', city: 'Doha', country: 'QA', level: 'mid', salaryMonthlyMin: null, salaryMonthlyMax: null, salaryCurrency: null });
    await seedJob(ctx, { id: 'gh:3', title: 'Chief Financial Officer', titleAr: 'المدير المالي', func: 'Finance', level: 'leadership', displayEmployer: 'Confidential employer', employer: 'Secret Holdings' });
    await seedJob(ctx, { id: 'gh:4', title: 'Old Role', status: 'expired' });
    await seedJob(ctx, { id: 'gh:5', title: 'Held Role', status: 'held' });
  });

  test('only live, unexpired jobs are listed', async () => {
    const r = await new Client(ctx.base).get('/jobs?pageSize=50');
    const ids = r.body.items.map((j: { id: string }) => j.id);
    assert.ok(ids.includes('gh:1') && ids.includes('gh:2') && ids.includes('gh:3'));
    assert.ok(!ids.includes('gh:4') && !ids.includes('gh:5'));
  });

  test('full-text, fuzzy (typo) and Arabic title search', async () => {
    const c = new Client(ctx.base);
    assert.equal((await c.get('/jobs?q=software')).body.items[0].id, 'gh:1');
    assert.equal((await c.get('/jobs?q=sofware%20enginer')).body.items[0]?.id, 'gh:1');
    assert.equal((await c.get(`/jobs?q=${encodeURIComponent('المدير المالي')}`)).body.items[0]?.id, 'gh:3');
  });

  test('role, location, level and salary filters', async () => {
    const c = new Client(ctx.base);
    assert.deepEqual((await c.get('/jobs?country=QA')).body.items.map((j: { id: string }) => j.id), ['gh:2']);
    assert.deepEqual((await c.get('/jobs?level=leadership')).body.items.map((j: { id: string }) => j.id), ['gh:3']);
    assert.deepEqual((await c.get('/jobs?func=Technology')).body.items.map((j: { id: string }) => j.id), ['gh:1']);
    const sal = (await c.get('/jobs?salaryMin=38000&currency=SAR')).body.items.map((j: { id: string }) => j.id);
    assert.deepEqual(sal, ['gh:1']);
    assert.ok((await c.get('/jobs')).body.facets.country.length >= 2);
  });

  test('confidential employer name never leaks', async () => {
    const r = await new Client(ctx.base).get('/jobs/gh:3');
    assert.equal(r.body.employer, 'Confidential employer');
    assert.ok(!JSON.stringify(r.body).includes('Secret Holdings'));
  });
});

describe('applications', () => {
  test('apply needs a CV, cannot duplicate, emails the seeker and logs a CRM activity', async () => {
    const s = await seeker(ctx.base);
    assert.equal((await s.post('/jobs/gh:1/apply')).body.error, 'resume_required');
    await uploadCv(s);
    const a = await s.post('/jobs/gh:1/apply', { note: 'Notice 1 month' });
    assert.equal(a.status, 201);
    const dup = await s.post('/jobs/gh:1/apply');
    assert.equal(dup.status, 409);
    const parallel = await Promise.all([1, 2, 3].map(() => s.post('/jobs/gh:2/apply')));
    assert.equal(parallel.filter((r) => r.status === 201).length, 1);
    const mine = await s.get('/me/applications');
    assert.equal(mine.body.length, 2);
    const act = await db.execute(sql`select count(*)::int n from lead_activities la join leads l on l.id=la.lead_id where l.user_id=${s.userId} and la.kind='application'`);
    assert.equal(act.rows[0].n, 2);
  });

  test('cannot apply to a held or expired job', async () => {
    const s = await seeker(ctx.base); await uploadCv(s);
    assert.equal((await s.post('/jobs/gh:5/apply')).status, 404);
    assert.equal((await s.post('/jobs/gh:4/apply')).status, 404);
  });
});

describe('staff access', () => {
  test('seekers cannot reach staff routes', async () => {
    const s = await seeker(ctx.base);
    assert.equal((await s.get('/staff/applications')).status, 403);
    assert.equal((await new Client(ctx.base).get('/staff/applications')).status, 401);
  });

  test('staff see only applications for their internal employers; admin sees all', async () => {
    const admin = await staff(ctx, 'admin');
    const s1 = await staff(ctx); const s2 = await staff(ctx);
    const [emp] = (await db.execute<{ id: string }>(sql`insert into employers (name, kind) values ('Al Noor Hospital', 'internal') returning id`)).rows;
    await db.execute(sql`insert into employer_users (employer_id, user_id) values (${emp.id}, ${s1.userId})`);
    const job = await s1.post('/staff/jobs', { employerId: emp.id, title: 'ICU Nurse Manager', country: 'AE', city: 'Abu Dhabi', level: 'senior', func: 'Healthcare', employmentType: 'full-time', description: 'Lead a 30-bed ICU nursing team in Abu Dhabi.' });
    assert.equal(job.status, 201);
    assert.equal((await s2.post('/staff/jobs', { employerId: emp.id, title: 'X job', country: 'AE', level: 'mid', func: 'Healthcare', employmentType: 'full-time', description: 'Not allowed to post this one at all.' })).status, 403);

    const seekerC = await seeker(ctx.base); await uploadCv(seekerC);
    const app = await seekerC.post(`/jobs/${encodeURIComponent(job.body.id)}/apply`);
    assert.equal(app.status, 201);

    assert.equal((await s1.get('/staff/applications')).body.length, 1);
    assert.equal((await s2.get('/staff/applications')).body.length, 0);
    assert.equal((await s2.get(`/staff/applications/${app.body.id}`)).status, 404);
    assert.ok((await admin.get('/staff/applications')).body.length >= 1);

    const mv = await s1.post(`/staff/applications/${app.body.id}/status`, { status: 'shortlisted' });
    assert.equal(mv.status, 200);
    assert.equal((await s1.post(`/staff/applications/${app.body.id}/status`, { status: 'hired' })).status, 409);
    const cv = await s1.get(`/staff/applications/${app.body.id}/cv`);
    assert.equal(cv.status, 200);
    assert.equal((await s2.get(`/staff/applications/${app.body.id}/cv`)).status, 404);
  });

  test('held ingested jobs can be reviewed', async () => {
    const st = await staff(ctx);
    const held = await st.get('/staff/jobs-held');
    assert.ok(held.body.some((j: { id: string }) => j.id === 'gh:5'));
    assert.equal((await st.post('/staff/jobs/gh:5/review', { decision: 'live' })).status, 200);
    assert.equal((await new Client(ctx.base).get('/jobs/gh:5')).status, 200);
  });
});
