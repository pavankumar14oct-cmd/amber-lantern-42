import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { EntitlementsService, type EntKind } from '../commerce/entitlements.service.js';
import { MemoryEmail } from '../email/providers.js';
import { Client, seedJob, seeker, sentTo, staff, start, uploadCv, type Ctx } from '../test/harness.js';
import { AgentsService } from './agents.service.js';
import { AgencyService } from './agency.service.js';

process.env.SES_WEBHOOK_TOKEN = 'ses-token-0123456789abcdef';
let ctx: Ctx; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); });
after(() => ctx.close());

const grant = (userId: string, kind: EntKind, days?: number) => ctx.app.get(EntitlementsService).grant(userId, { userId, kind, days, reason: 'test' }, null);
async function navigatorSeeker(consents: string[] = ['auto_apply']) {
  const s = await seeker(ctx.base);
  const up = await uploadCv(s);
  for (const k of consents) await s.req('PUT', `/me/consents/${k}`, { granted: true });
  return Object.assign(s, { resumeId: up.body.id as string });
}
const internal = (over: Record<string, unknown> = {}) => seedJob(ctx, { origin: 'internal', ...over });
const agentBody = { name: 'Finance roles', roles: ['Finance Manager', 'FP&A Lead'], countries: ['AE', 'QA'] };

describe('Career Navigator job agents', () => {
  test('needs auto-apply consent and an active Career Navigator entitlement', async () => {
    const s = await navigatorSeeker([]);
    assert.equal((await s.post('/me/agents', agentBody)).body.error, 'consent_required:auto_apply');
    await s.req('PUT', '/me/consents/auto_apply', { granted: true });
    assert.equal((await s.post('/me/agents', agentBody)).body.error, 'entitlement_required:career_navigator');
  });

  test('validates roles (max 8) and GCC locations', async () => {
    const s = await navigatorSeeker();
    await grant(s.userId, 'career_navigator', 30);
    assert.equal((await s.post('/me/agents', { ...agentBody, roles: Array.from({ length: 9 }, (_, i) => `Role ${i}`) })).status, 400);
    assert.equal((await s.post('/me/agents', { ...agentBody, countries: ['US'] })).status, 400);
  });

  test('applies to matching internal jobs only, once, and emails the seeker', async () => {
    const s = await navigatorSeeker();
    await grant(s.userId, 'career_navigator', 30);
    const hit = await internal({ title: 'Senior Finance Manager', country: 'AE' });
    const hit2 = await internal({ title: 'FP&A Lead - Retail', country: 'QA' });
    await internal({ title: 'Senior Finance Manager', country: 'SA' }); // wrong country
    await internal({ title: 'Warehouse Supervisor', country: 'AE' }); // wrong role
    await seedJob(ctx, { title: 'Finance Manager', country: 'AE' }); // ingested, not on Khaleej Careers
    await internal({ title: 'Finance Manager', country: 'AE', status: 'held' }); // not live
    const a = await s.post('/me/agents', agentBody);
    assert.equal(a.status, 201);
    assert.equal(a.body.entitlementId, undefined);
    assert.deepEqual(a.body.roles, ['FP&A Lead', 'Finance Manager']);
    // first run happens on creation
    const apps = (await s.get('/me/applications')).body as { job: { id: string }; via: string }[];
    assert.deepEqual(apps.map((x) => x.job.id).sort(), [hit.id, hit2.id].sort());
    assert.ok(apps.every((x) => x.via === 'agent'));
    const mail = sentTo(s.email).filter((m) => m.tags?.template === 'agent_applied');
    assert.equal(mail.length, 1);
    assert.match(mail[0].text, /Senior Finance Manager/);
    // a second run finds nothing new and sends nothing
    const r2 = await ctx.app.get(AgentsService).run(a.body.id);
    assert.equal(r2.applied, 0);
    assert.equal(sentTo(s.email).filter((m) => m.tags?.template === 'agent_applied').length, 1);
    const got = await s.get(`/me/agents/${a.body.id}`);
    assert.equal(got.body.runs.length, 2);
    assert.equal(got.body.runs[0].applied + got.body.runs[1].applied, 2);
  });

  test('a manual application blocks the agent from a duplicate', async () => {
    const s = await navigatorSeeker();
    await grant(s.userId, 'career_navigator', 30);
    const j = await internal({ title: 'Finance Manager', country: 'AE' });
    assert.equal((await s.post(`/jobs/${encodeURIComponent(j.id)}/apply`, {})).status, 201);
    await s.post('/me/agents', agentBody);
    const apps = ((await s.get('/me/applications')).body as { via: string; job: { id: string } }[]).filter((x) => x.job.id === j.id);
    assert.equal(apps.length, 1);
    assert.equal(apps[0].via, 'manual');
  });

  test('paused and deleted agents do not run; resume re-checks consent; other users cannot touch it', async () => {
    const s = await navigatorSeeker();
    await grant(s.userId, 'career_navigator', 30);
    const a = await s.post('/me/agents', agentBody);
    const other = await navigatorSeeker();
    assert.equal((await other.patch(`/me/agents/${a.body.id}`, { status: 'paused' })).status, 404);
    assert.equal((await s.patch(`/me/agents/${a.body.id}`, { status: 'paused' })).body.status, 'paused');
    await internal({ title: 'Finance Manager', country: 'AE' });
    assert.equal((await ctx.app.get(AgentsService).run(a.body.id)).skipped, 'agent_not_active');
    await s.req('PUT', '/me/consents/auto_apply', { granted: false });
    assert.equal((await s.patch(`/me/agents/${a.body.id}`, { status: 'active' })).body.error, 'consent_required:auto_apply');
    assert.equal((await s.del(`/me/agents/${a.body.id}`)).status, 204);
    assert.equal((await s.get('/me/agents')).body.length, 0);
  });

  test('withdrawn consent or an expired service pauses the agent on the next run', async () => {
    const s = await navigatorSeeker();
    const e = await grant(s.userId, 'career_navigator', 30);
    const a = await s.post('/me/agents', agentBody);
    await db.execute(sql`update entitlements set expires_at = now() - interval '1 minute' where id = ${e.id}`);
    await db.execute(sql`update job_agents set last_run_at = now() - interval '7 hours' where id = ${a.body.id}`);
    await ctx.app.get(AgentsService).sweep();
    const got = await s.get(`/me/agents/${a.body.id}`);
    assert.equal(got.body.status, 'paused');
    assert.equal(got.body.runs[0].error, 'entitlement_required:career_navigator');
  });

  test('at most 3 agents per seeker', async () => {
    const s = await navigatorSeeker();
    await grant(s.userId, 'career_navigator', 30);
    for (let i = 0; i < 3; i++) assert.equal((await s.post('/me/agents', { ...agentBody, name: `A${i}` })).status, 201);
    assert.equal((await s.post('/me/agents', agentBody)).body.error, 'too_many_agents');
  });
});

describe('agency submissions', () => {
  let admin: Client & { userId: string };
  before(async () => {
    admin = await staff(ctx, 'admin');
    const csv = 'Agency,Location,Email\nGulf Talent Partners,Dubai,cv@gulftalent.example\n"Doha Search, LLC",Doha,jobs@dohasearch.example\nBad Row,Dubai,not-an-email\nRiyadh Hire,Riyadh,hr@riyadhhire.example\nBounced Ltd,Dubai,bounce@bounced.example\n';
    const fd = new FormData();
    fd.append('file', new Blob([csv], { type: 'text/csv' }), 'agencies.csv');
    const r = await admin.req('POST', '/admin/agency-contacts/import', fd);
    assert.equal(r.status, 201);
    assert.equal(r.body.imported, 4);
    assert.deepEqual(r.body.invalidRows, [4]);
  });

  test('only admins import; seekers see locations, not agency emails', async () => {
    const s = await navigatorSeeker([]);
    assert.equal((await s.get('/admin/agency-contacts')).status, 403);
    const locs = (await s.get('/agency/locations')).body as { location: string; agencies: number }[];
    assert.deepEqual(locs.map((l) => l.location), ['Doha', 'Dubai', 'Riyadh']);
    assert.ok(!JSON.stringify(locs).includes('@'));
  });

  test('campaign needs consent and a paid service; sends once per agency with unsubscribe; one campaign per purchase', async () => {
    const s = await navigatorSeeker([]);
    await s.patch('/me/profile', { headline: 'Senior Finance Manager', yearsExperience: 9 });
    const body = { resumeId: s.resumeId, locations: ['Dubai', 'Doha'] };
    assert.equal((await s.post('/me/agency-campaigns', body)).body.error, 'consent_required:agency_submission');
    await s.req('PUT', '/me/consents/agency_submission', { granted: true });
    assert.equal((await s.post('/me/agency-campaigns', body)).body.error, 'entitlement_required:career_navigator');
    await grant(s.userId, 'leadership_aid', 90);
    assert.equal((await s.post('/me/agency-campaigns', { ...body, locations: ['Atlantis'] })).body.error, 'invalid_locations');
    const before = MemoryEmail.sent.length;
    const c = await s.post('/me/agency-campaigns', body);
    assert.equal(c.status, 201);
    assert.deepEqual(c.body.counts, { sent: 3 });
    assert.equal(c.body.status, 'completed');
    const sent = MemoryEmail.sent.slice(before).filter((m) => m.tags?.template === 'agency_submission');
    assert.deepEqual(sent.map((m) => m.to).sort(), ['bounce@bounced.example', 'cv@gulftalent.example', 'jobs@dohasearch.example']);
    const m = sent.find((x) => x.to === 'cv@gulftalent.example')!;
    assert.match(m.text, /Senior Finance Manager with 9 years/);
    assert.match(m.headers!['List-Unsubscribe'], /agency\/unsubscribe\?e=cv%40gulftalent.example&t=[0-9a-f]{64}/);
    assert.equal(m.headers!['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
    // the CV link in the email works without a session
    const cvUrl = m.text.match(/CV \(link valid for 7 days\): (\S+)/)![1];
    assert.equal((await fetch(ctx.base + cvUrl.replace(/^https?:\/\/[^/]+(\/api)?/, ''))).status, 200);
    // retrying a send does not email twice
    const [log] = (await db.execute<{ id: string }>(sql`select id from submission_logs limit 1`)).rows;
    await ctx.app.get(AgencyService).send(log.id);
    assert.equal(MemoryEmail.sent.slice(before).filter((x) => x.tags?.template === 'agency_submission').length, 3);
    assert.equal((await s.post('/me/agency-campaigns', body)).body.error, 'campaign_already_used');
  });

  test('unsubscribe link suppresses the agency for future campaigns; forged links fail', async () => {
    const svc = ctx.app.get(AgencyService);
    const url = new URL('http://x' + svc.unsubscribeUrl('CV@GulfTalent.example'));
    const anon = new Client(ctx.base);
    assert.equal((await anon.get(`/agency/unsubscribe?e=${encodeURIComponent('hr@riyadhhire.example')}&t=${url.searchParams.get('t')}`)).status, 403);
    assert.equal((await anon.post(`/agency/unsubscribe${url.search}`)).status, 200);
    const s = await navigatorSeeker(['agency_submission']);
    await grant(s.userId, 'career_navigator', 30);
    const before = MemoryEmail.sent.length;
    const c = await s.post('/me/agency-campaigns', { resumeId: s.resumeId, locations: ['Dubai'] });
    assert.deepEqual(c.body.counts, { sent: 1, suppressed: 1 });
    assert.deepEqual(MemoryEmail.sent.slice(before).filter((m) => m.tags?.template === 'agency_submission').map((m) => m.to), ['bounce@bounced.example']);
  });

  test('SES feedback: token required; delivery and permanent bounce update logs and suppress', async () => {
    const [log] = (await db.execute<{ provider_message_id: string }>(sql`select l.provider_message_id from submission_logs l join agency_contacts a on a.id = l.agency_contact_id where a.email = 'bounce@bounced.example' limit 1`)).rows;
    const sns = (m: object) => JSON.stringify({ Type: 'Notification', Message: JSON.stringify(m) });
    const post = (token: string, payload: string) => fetch(`${ctx.base}/webhooks/ses?token=${token}`, { method: 'POST', headers: { 'content-type': 'text/plain; charset=UTF-8' }, body: payload });
    assert.equal((await post('wrong-token-0123456789abcd', sns({ eventType: 'Bounce' }))).status, 403);
    const r = await post(process.env.SES_WEBHOOK_TOKEN!, sns({ eventType: 'Bounce', mail: { messageId: log.provider_message_id }, bounce: { bounceType: 'Permanent', bouncedRecipients: [{ emailAddress: 'bounce@bounced.example' }] } }));
    assert.equal(r.status, 200);
    const st = await db.execute(sql`select status from submission_logs where provider_message_id = ${log.provider_message_id}`);
    assert.equal(st.rows[0].status, 'bounced');
    const sup = await db.execute(sql`select reason from suppression_list where email = 'bounce@bounced.example'`);
    assert.equal(sup.rows[0].reason, 'bounce');
    const contacts = (await admin.get('/admin/agency-contacts?location=Dubai')).body as { email: string; suppressed: boolean }[];
    assert.equal(contacts.find((c) => c.email === 'bounce@bounced.example')!.suppressed, true);
  });
});
