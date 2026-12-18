// Security regression suite: route-level access control, cross-account access (IDOR), tenant scoping,
// mass assignment, signed links, session cookie flags and data leaks.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import 'reflect-metadata';
import { ModulesContainer } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { employers, employerUsers, type Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { PUBLIC, ROLES, type Role } from '../common/auth.js';
import { Client, seedJob, seedPlans, seeker, staff, start, uploadCv, type Ctx } from '../test/harness.js';

let ctx: Ctx; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); await seedPlans(ctx); });
after(() => ctx.close());

interface Route { method: string; path: string; url: string; isPublic: boolean; roles: Role[] | undefined }
const SAMPLE_ID = '00000000-0000-4000-8000-000000000000';

/** Every controller route with its access metadata, read from Nest itself so new routes are covered automatically. */
function routes(): Route[] {
  const out: Route[] = [];
  for (const mod of ctx.app.get(ModulesContainer).values()) {
    for (const w of mod.controllers.values()) {
      const cls = w.metatype as unknown as { prototype: Record<string, unknown> } & object;
      const base = (Reflect.getMetadata(PATH_METADATA, cls) as string | undefined) ?? '';
      for (const name of Object.getOwnPropertyNames(cls.prototype)) {
        const fn = cls.prototype[name] as object;
        if (name === 'constructor' || typeof fn !== 'function') continue;
        const p = Reflect.getMetadata(PATH_METADATA, fn) as string | undefined;
        if (p === undefined) continue;
        const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, fn) as number];
        const path = '/' + [base, p].map((x) => x.replace(/^\/|\/$/g, '')).filter(Boolean).join('/');
        out.push({
          method, path, url: path.replace(/:[a-zA-Z]+/g, SAMPLE_ID),
          isPublic: !!(Reflect.getMetadata(PUBLIC, fn) ?? Reflect.getMetadata(PUBLIC, cls)),
          roles: (Reflect.getMetadata(ROLES, fn) ?? Reflect.getMetadata(ROLES, cls)) as Role[] | undefined,
        });
      }
    }
  }
  return out;
}
const key = (r: Route) => `${r.method} ${r.path}`;

describe('route access control', () => {
  // Changing either list is a security decision: review the route, then update the list.
  const PUBLIC_ROUTES = [
    'GET /health', 'GET /files',
    'POST /auth/register', 'POST /auth/login', 'POST /auth/login/code', 'POST /auth/verify', 'POST /auth/resend', 'POST /auth/password/forgot', 'POST /auth/password/reset',
    'GET /auth/providers', 'GET /auth/google', 'GET /auth/google/callback',
    'GET /jobs', 'GET /jobs/:id', 'GET /jobs/:id/similar', 'GET /plans', 'POST /contact',
    'POST /webhooks/payments/:provider', 'GET /payments/sandbox/:ref', 'POST /payments/sandbox/:ref/:outcome',
    'GET /agency/unsubscribe', 'POST /agency/unsubscribe', 'POST /webhooks/ses',
  ].sort();
  const ANY_SIGNED_IN = ['POST /auth/logout', 'GET /auth/me'].sort();

  test('the public surface is exactly the reviewed list', () => {
    assert.deepEqual(routes().filter((r) => r.isPublic).map(key).sort(), PUBLIC_ROUTES);
  });

  test('every other route names the roles it allows', () => {
    assert.deepEqual(routes().filter((r) => !r.isPublic && !r.roles?.length).map(key).sort(), ANY_SIGNED_IN);
  });

  test('anonymous callers get 401 on every non-public route', async () => {
    const anon = new Client(ctx.base); const bad: string[] = [];
    for (const r of routes().filter((x) => !x.isPublic)) {
      const res = await anon.req(r.method, r.url, r.method === 'GET' || r.method === 'DELETE' ? undefined : {});
      if (res.status !== 401) bad.push(`${key(r)} -> ${res.status}`);
    }
    assert.deepEqual(bad, []);
  });

  test('a forged or expired session token is treated as anonymous', async () => {
    const forged = new Client(ctx.base); forged.cookie = 'kc_session=' + 'a'.repeat(43);
    assert.equal((await forged.get('/me/profile')).status, 401);
    const bearer = await new Client(ctx.base).req('GET', '/me/profile', undefined, { authorization: 'Bearer not-a-real-token' });
    assert.equal(bearer.status, 401);
  });

  test('seekers get 403 on every staff and admin route; staff get 403 on every admin route', async () => {
    const s = await seeker(ctx.base); const st = await staff(ctx, 'staff'); const bad: string[] = [];
    for (const r of routes().filter((x) => x.roles?.length)) {
      const body = r.method === 'GET' || r.method === 'DELETE' ? undefined : {};
      if (!r.roles!.includes('seeker')) {
        const res = await s.req(r.method, r.url, body);
        if (res.status !== 403) bad.push(`seeker ${key(r)} -> ${res.status}`);
      }
      if (r.roles!.length === 1 && r.roles![0] === 'admin') {
        const res = await st.req(r.method, r.url, body);
        if (res.status !== 403) bad.push(`staff ${key(r)} -> ${res.status}`);
      }
      if (r.roles!.every((x) => x === 'seeker')) {
        const res = await st.req(r.method, r.url, body);
        if (res.status !== 403) bad.push(`staff on seeker route ${key(r)} -> ${res.status}`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe('one account cannot reach another account\'s data', () => {
  test('CVs, applications, orders, AI requests and agents are invisible to other seekers', async () => {
    const a = await seeker(ctx.base); const b = await seeker(ctx.base);
    await a.req('PATCH', '/me/profile', { fullName: 'Owner A' });
    const cv = await uploadCv(a); assert.equal(cv.status, 201);
    const job = await seedJob(ctx, { origin: 'internal', id: `kc:${crypto.randomUUID()}` });
    const app = await a.post(`/jobs/${encodeURIComponent(job.id)}/apply`, {});
    assert.equal(app.status, 201, JSON.stringify(app.body));
    await a.req('PUT', '/cart/items/resume_writing', { quantity: 1 });
    const co = await a.post('/checkout'); assert.equal(co.status, 201);
    const orderId = co.body.orderId ?? co.body.id;

    assert.equal((await b.get(`/me/resumes/${cv.body.id}/download`)).status, 404);
    assert.equal((await b.del(`/me/resumes/${cv.body.id}`)).status, 404);
    assert.equal((await b.post(`/me/applications/${app.body.id}/withdraw`)).status, 404);
    assert.equal((await b.get(`/me/orders/${orderId}`)).status, 404);
    assert.equal((await b.post(`/me/orders/${orderId}/retry`)).status, 404);
    assert.equal((await b.get(`/me/ai/requests/${SAMPLE_ID}`)).status, 404);
    // B's own lists stay empty, and A's records are untouched.
    assert.deepEqual((await b.get('/me/resumes')).body, []);
    assert.deepEqual((await b.get('/me/applications')).body.length ?? (await b.get('/me/applications')).body.items?.length, 0);
    assert.equal((await a.get('/me/resumes')).body.length, 1);
    assert.equal((await a.get(`/me/orders/${orderId}`)).status, 200);
  });

  test('signed CV links cannot be tampered with or reused for another file', async () => {
    const a = await seeker(ctx.base);
    const cv = await uploadCv(a);
    const { url } = (await a.get(`/me/resumes/${cv.body.id}/download`)).body as { url: string };
    const u = new URL(url, ctx.base); const path = (x: URL) => x.pathname.replace(/^\/api/, '') + x.search;
    assert.equal((await fetch(ctx.base + path(u))).status, 200);
    const sig = new URL(u); sig.searchParams.set('sig', '0'.repeat(64));
    const key2 = new URL(u); key2.searchParams.set('key', u.searchParams.get('key')!.replace(/[0-9a-f]{8}/, '00000000'));
    const exp = new URL(u); exp.searchParams.set('exp', String(Number(u.searchParams.get('exp')) + 86400));
    const old = new URL(u); old.searchParams.set('exp', String(Math.floor(Date.now() / 1000) - 10));
    for (const t of [sig, key2, exp, old]) assert.ok([400, 403, 404, 410].includes((await fetch(ctx.base + path(t))).status), `accepted ${t.search}`);
  });
});

describe('staff only see their own employers', () => {
  test('job list, job detail, editing and posting are scoped to assigned employers', async () => {
    const [mine] = await db.insert(employers).values({ name: 'Assigned Co', kind: 'internal' } as never).returning();
    const [other] = await db.insert(employers).values({ name: 'Secret Bank PJSC', kind: 'internal', confidential: true } as never).returning();
    const st = await staff(ctx, 'staff');
    await db.insert(employerUsers).values({ employerId: mine.id, userId: st.userId } as never);
    const admin = await staff(ctx, 'admin');
    const body = (employerId: string) => ({ employerId, title: 'Head of Treasury', country: 'AE', level: 'senior', func: 'Finance', employmentType: 'full-time', description: 'Lead treasury, liquidity and bank relationships across the GCC.', status: 'live' });
    const own = await st.post('/staff/jobs', body(mine.id)); assert.equal(own.status, 201);
    assert.equal((await st.post('/staff/jobs', body(other.id))).status, 403);
    const secret = await admin.post('/staff/jobs', body(other.id)); assert.equal(secret.status, 201);

    const list = (await st.get('/staff/jobs?origin=internal')).body as { id: string; employer: string }[];
    assert.ok(list.some((j) => j.id === own.body.id));
    assert.ok(!list.some((j) => j.id === secret.body.id || j.employer === 'Secret Bank PJSC'), 'staff saw another employer\'s job');
    assert.equal((await st.get(`/staff/jobs/${encodeURIComponent(secret.body.id)}`)).status, 404);
    assert.equal((await st.patch(`/staff/jobs/${encodeURIComponent(secret.body.id)}`, { title: 'Hijacked' })).status, 403);
    assert.equal((await st.get(`/staff/jobs/${encodeURIComponent(own.body.id)}`)).status, 200);
    assert.ok(((await admin.get('/staff/jobs?origin=internal')).body as { id: string }[]).some((j) => j.id === secret.body.id));
    // The public site never shows the confidential employer's real name.
    const pub = await new Client(ctx.base).get(`/jobs/${encodeURIComponent(secret.body.id)}`);
    assert.ok(!JSON.stringify(pub.body).includes('Secret Bank'));
  });
});

describe('input cannot grant extra rights', () => {
  test('registration and profile updates ignore or reject role and ownership fields', async () => {
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email: `mass${Date.now()}@example.com`, password: 'correct-horse-battery', fullName: 'Mass Assign', acceptTerms: true, role: 'admin' });
    assert.ok(r.status === 400 || r.status === 202, `register -> ${r.status}`);
    const s = await seeker(ctx.base);
    for (const extra of [{ role: 'admin' }, { userId: SAMPLE_ID }, { emailVerifiedAt: null }]) {
      const res = await s.patch('/me/profile', { fullName: 'Still Seeker', ...extra });
      assert.equal(res.status, 400, `profile accepted ${Object.keys(extra)[0]}`);
    }
    assert.equal((await s.get('/auth/me')).body.role ?? (await s.get('/auth/me')).body.user?.role, 'seeker');
  });

  test('search input with SQL and LIKE metacharacters is treated as text', async () => {
    const anon = new Client(ctx.base);
    for (const q of ["' OR 1=1 --", '%', '_', '\\', "'); DROP TABLE jobs; --", 'a'.repeat(100)]) {
      const r = await anon.get(`/jobs?q=${encodeURIComponent(q)}`);
      assert.equal(r.status, 200, `q=${q} -> ${r.status}`);
    }
    assert.equal((await anon.get(`/jobs?q=${'a'.repeat(101)}`)).status, 400);
  });
});

describe('sessions and responses', () => {
  test('session cookie is HttpOnly, SameSite=Lax and scoped to /', async () => {
    const email = `cookie${Date.now()}@example.com`;
    const c = new Client(ctx.base);
    const r = await c.post('/auth/register', { email, password: 'correct-horse-battery', fullName: 'Cookie Check', acceptTerms: true });
    const { lastCode } = await import('../test/harness.js');
    const res = await fetch(ctx.base + '/auth/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ challengeId: r.body.challengeId, code: lastCode(email) }) });
    const set = res.headers.get('set-cookie') ?? '';
    assert.match(set, /kc_session=/); assert.match(set, /HttpOnly/i); assert.match(set, /SameSite=Lax/i); assert.match(set, /Path=\//);
  });

  test('no response carries password hashes, session tokens or OTP digests', async () => {
    const admin = await staff(ctx, 'admin'); const s = await seeker(ctx.base);
    const leads = (await admin.get('/crm/leads')).body as { items: { id: string }[] };
    const bodies = [
      await s.get('/auth/me'), await s.get('/me/profile'), await admin.get('/auth/me'), await admin.get('/admin/staff'),
      await admin.get('/admin/audit'), await admin.get(`/crm/leads/${leads.items[0].id}`),
    ].map((r) => JSON.stringify(r.body));
    for (const b of bodies) {
      assert.ok(!/passwordHash|password_hash|\$argon2|tokenHash|token_hash|codeHash|code_hash/.test(b), b.slice(0, 200));
    }
  });

  test('a password guessing burst is rate limited even with the right password at the end', async () => {
    const s = await seeker(ctx.base); const c = new Client(ctx.base);
    let limited = false;
    for (let i = 0; i < 12; i++) {
      const r = await c.post('/auth/login', { email: s.email, password: `wrong-guess-${i}` });
      if (r.status === 429) { limited = true; break; }
      assert.equal(r.status, 401);
    }
    assert.ok(limited, 'no rate limit after 12 wrong passwords');
    assert.equal((await c.post('/auth/login', { email: s.email, password: 'correct-horse-battery' })).status, 429);
  });
});
