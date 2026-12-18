import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { Client, seeker, staff, start, type Ctx } from '../test/harness.js';

let ctx: Ctx; let db: Db;
let admin: Awaited<ReturnType<typeof staff>>, s1: Awaited<ReturnType<typeof staff>>, s2: Awaited<ReturnType<typeof staff>>;
let leadId: string;
before(async () => {
  ctx = await start(); db = ctx.app.get(DB);
  admin = await staff(ctx, 'admin'); s1 = await staff(ctx); s2 = await staff(ctx);
  await seeker(ctx.base, 'lead1@example.com', 'Lead One');
  await seeker(ctx.base, 'lead2@example.com', '=HYPERLINK("http://x")');
  leadId = (await db.execute<{ id: string }>(sql`select id from leads where email_norm='lead1@example.com'`)).rows[0].id;
});
after(() => ctx.close());

test('new leads start unassigned and invisible to staff', async () => {
  assert.equal((await s1.get('/crm/leads')).body.total, 0);
  assert.equal((await s1.get(`/crm/leads/${leadId}`)).status, 404);
  assert.equal((await admin.get('/crm/dashboard')).body.unassigned, 2);
});

test('admin transfer is atomic and logs previous and new owner', async () => {
  const t1 = await admin.post('/crm/leads/transfer', { leadIds: [leadId], toOwnerId: s1.userId });
  assert.equal(t1.body.transferred, 1);
  assert.equal((await s1.get('/crm/leads')).body.total, 1);
  const t2 = await admin.post('/crm/leads/transfer', { leadIds: [leadId], toOwnerId: s2.userId });
  assert.equal(t2.status, 200);
  assert.equal((await s1.get(`/crm/leads/${leadId}`)).status, 404);
  const d = await s2.get(`/crm/leads/${leadId}`);
  assert.equal(d.status, 200);
  assert.equal(d.body.assignmentHistory[0].fromOwnerId, s1.userId);
  assert.equal(d.body.assignmentHistory[0].toOwnerId, s2.userId);
  const a = await db.execute(sql`select meta from audit_logs where action='lead.transfer' order by id desc limit 1`);
  assert.deepEqual(a.rows[0].meta, { from: s1.userId, to: s2.userId });
  // an unknown lead id fails the whole batch
  const bad = await admin.post('/crm/leads/transfer', { leadIds: [leadId, '00000000-0000-4000-8000-000000000000'], toOwnerId: s1.userId });
  assert.equal(bad.status, 404);
  assert.equal((await s2.get(`/crm/leads/${leadId}`)).status, 200);
  // only staff can own leads
  const seekerId = (await db.execute<{ id: string }>(sql`select id from users where email='lead1@example.com'`)).rows[0].id;
  assert.equal((await admin.post('/crm/leads/transfer', { leadIds: [leadId], toOwnerId: seekerId })).body.error, 'invalid_owner');
});

test('owner can add notes and change status; others cannot', async () => {
  assert.equal((await s2.post(`/crm/leads/${leadId}/notes`, { text: 'Called, wants senior finance roles in Dubai' })).status, 201);
  assert.equal((await s2.patch(`/crm/leads/${leadId}/status`, { status: 'contacted' })).status, 200);
  assert.equal((await s1.post(`/crm/leads/${leadId}/notes`, { text: 'x' })).status, 404);
  const d = await s2.get(`/crm/leads/${leadId}`);
  assert.ok(d.body.activities.some((a: { kind: string }) => a.kind === 'note'));
  assert.equal(d.body.status, 'contacted');
});

test('only admin can transfer or export; export is audited and formula-safe', async () => {
  assert.equal((await s1.post('/crm/leads/transfer', { leadIds: [leadId], toOwnerId: s1.userId })).status, 403);
  assert.equal((await s1.get('/crm/export.xlsx')).status, 403);
  const res = await fetch(ctx.base + '/crm/export.xlsx', { headers: { cookie: admin.cookie } });
  assert.equal(res.status, 200);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(await res.arrayBuffer()) as never);
  const ws = wb.getWorksheet('Leads')!;
  assert.equal(ws.rowCount, 3);
  const names = [ws.getRow(2).getCell(2).value, ws.getRow(3).getCell(2).value];
  assert.ok(names.includes(`'=HYPERLINK("http://x")`));
  const a = await db.execute(sql`select meta from audit_logs where action='crm.export'`);
  assert.equal((a.rows[0].meta as { rows: number }).rows, 2);
});

test('admin creates staff who set a password via email OTP; locking revokes sessions', async () => {
  const c = await admin.post('/admin/staff', { email: 'NewStaff@kc.test', role: 'staff' });
  assert.equal(c.status, 201);
  const { lastCode } = await import('../test/harness.js');
  const n = new Client(ctx.base);
  const f = await n.post('/auth/password/forgot', { email: 'newstaff@kc.test' });
  assert.equal((await n.post('/auth/password/reset', { challengeId: f.body.challengeId, code: lastCode('newstaff@kc.test'), password: 'new-staff-password-1' })).status, 200);
  const l = await n.post('/auth/login', { email: 'newstaff@kc.test', password: 'new-staff-password-1' });
  assert.equal(l.body.otpRequired, true);
  await n.post('/auth/verify', { challengeId: l.body.challengeId, code: lastCode('newstaff@kc.test') });
  assert.equal((await n.get('/crm/dashboard')).status, 200);
  assert.equal((await admin.post(`/admin/users/${c.body.id}/status`, { status: 'locked' })).status, 200);
  assert.equal((await n.get('/crm/dashboard')).status, 401);
});

describe('contact form', () => {
  test('creates a lead; honeypot and rate limit apply', async () => {
    const anon = new Client(ctx.base);
    const r = await anon.post('/contact', { name: 'Omar Saeed', email: 'omar@example.com', topic: 'Leadership Aid', message: 'Please call me about Leadership Aid.' });
    assert.equal(r.status, 202);
    const lead = await db.execute(sql`select source from leads where email_norm = 'omar@example.com'`);
    assert.equal(lead.rows[0].source, 'contact_form');
    assert.equal((await anon.post('/contact', { name: 'Bot', email: 'b@example.com', topic: 'x', message: 'hello there', website: 'spam' })).status, 400);
    for (let i = 0; i < 4; i++) await anon.post('/contact', { name: 'Omar Saeed', email: 'omar@example.com', topic: 'x', message: 'again and again' });
    assert.equal((await anon.post('/contact', { name: 'Omar Saeed', email: 'omar@example.com', topic: 'x', message: 'one more' })).status, 429);
  });
});
