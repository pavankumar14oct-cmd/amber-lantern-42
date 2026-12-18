// Integration test harness: real Postgres + Redis, inline queues, in-memory email.
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://kc:kc@localhost:5432/kc_test';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/15';
process.env.SESSION_SECRET ??= 'test-session-secret-123456';
process.env.OTP_PEPPER ??= 'test-pepper';
process.env.EMAIL_PROVIDER = 'memory';
process.env.QUEUES_INLINE = '1';
process.env.PAYMENT_WEBHOOK_SECRET = 'whsec_test';

const { createApp } = await import('../bootstrap.js');
const { MemoryEmail } = await import('../email/providers.js');
const { Redis } = await import('ioredis');

export async function resetDb() {
  const admin = new pg.Client({ connectionString: process.env.DATABASE_URL!.replace(/\/[^/]+$/, '/postgres') });
  await admin.connect();
  const name = new URL(process.env.DATABASE_URL!).pathname.slice(1);
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');
  await migrate(drizzle(pool), { migrationsFolder: fileURLToPath(new URL('../../../../packages/db/migrations', import.meta.url)) });
  await pool.end();
  const r = new Redis(process.env.REDIS_URL!);
  await r.flushdb();
  r.disconnect();
}

export interface Ctx { base: string; close(): Promise<void>; app: Awaited<ReturnType<typeof createApp>> }

export async function start(): Promise<Ctx> {
  await resetDb();
  const app = await createApp();
  await app.listen(0);
  const addr = app.getHttpServer().address() as { port: number };
  return { app, base: `http://127.0.0.1:${addr.port}`, close: () => app.close() };
}

/** Tiny cookie-aware client. */
export class Client {
  cookie = '';
  constructor(private base: string) {}
  async req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await fetch(this.base + path, {
      method, headers: { ...(body !== undefined && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(this.cookie ? { cookie: this.cookie } : {}), ...headers },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const text = await res.text();
    let json: any; try { json = text ? JSON.parse(text) : undefined; } catch { json = text; }
    return { status: res.status, body: json, headers: res.headers };
  }
  get = (p: string) => this.req('GET', p);
  post = (p: string, b?: unknown, h?: Record<string, string>) => this.req('POST', p, b ?? {}, h);
  patch = (p: string, b?: unknown) => this.req('PATCH', p, b ?? {});
  del = (p: string) => this.req('DELETE', p);
}

export const sentTo = (email: string) => MemoryEmail.sent.filter((m) => m.to === email);
export function lastCode(email: string): string {
  const m = sentTo(email).filter((x) => x.tags?.template === 'otp').at(-1);
  const code = m?.subject.match(/\b(\d{6})\b/)?.[1];
  if (!code) throw new Error(`no OTP email for ${email}`);
  return code;
}
export const clearEmails = () => { MemoryEmail.sent.length = 0; };

/** Register + verify a seeker; returns a signed-in client. */
export async function seeker(base: string, email = `s${Math.random().toString(36).slice(2, 8)}@example.com`, fullName = 'Test Seeker') {
  const c = new Client(base);
  const r = await c.post('/auth/register', { email, password: 'correct-horse-battery', fullName, acceptTerms: true });
  const v = await c.post('/auth/verify', { challengeId: r.body.challengeId, code: lastCode(email) });
  if (v.status !== 200) throw new Error(`verify failed ${JSON.stringify(v.body)}`);
  return Object.assign(c, { email, userId: v.body.user.id as string });
}

/** Create a staff or admin account and sign it in through password + email OTP. */
export async function staff(ctx: Ctx, role: 'staff' | 'admin' = 'staff', email = `${role}${Math.random().toString(36).slice(2, 7)}@kc.test`) {
  const { AuthService } = await import('../auth/auth.service.js');
  const { DB } = await import('../common/tokens.js');
  const { users } = await import('@kc/db');
  const hash = await ctx.app.get(AuthService).hashPassword('staff-password-123');
  const [u] = await ctx.app.get(DB).insert(users).values({ email, passwordHash: hash, role, emailVerifiedAt: new Date() }).returning();
  const c = new Client(ctx.base);
  const l = await c.post('/auth/login', { email, password: 'staff-password-123' });
  const v = await c.post('/auth/verify', { challengeId: l.body.challengeId, code: lastCode(email) });
  if (v.status !== 200) throw new Error('staff login failed');
  return Object.assign(c, { email, userId: u.id as string });
}

export async function uploadCv(c: Client, file = 'cv.pdf') {
  const { readFile } = await import('node:fs/promises');
  const buf = await readFile(new URL(`../../test-fixtures/${file}`, import.meta.url));
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: 'application/pdf' }), file);
  return c.req('POST', '/me/resumes', fd);
}

/** Insert an ingested-style live job directly. */
export async function seedJob(ctx: Ctx, over: Record<string, unknown> = {}) {
  const { DB } = await import('../common/tokens.js');
  const { jobs } = await import('@kc/db');
  const id = (over.id as string) ?? `test:${Math.random().toString(36).slice(2, 10)}`;
  const [j] = await ctx.app.get(DB).insert(jobs).values({
    id, origin: 'ingested', title: 'Senior Finance Manager', employer: 'Falcon Ridge Logistics', displayEmployer: 'Falcon Ridge Logistics',
    city: 'Dubai', country: 'AE', level: 'senior', func: 'Finance', industry: 'Logistics', employmentType: 'full-time',
    salaryMonthlyMin: 35000, salaryMonthlyMax: 45000, salaryCurrency: 'AED', description: 'Lead FP&A and IFRS reporting for the GCC region.',
    postedAt: new Date(), expiresAt: new Date(Date.now() + 30 * 86400_000), status: 'live', ...over,
  } as never).returning();
  return j;
}

export async function seedPlans(ctx: Ctx) {
  const { DB } = await import('../common/tokens.js');
  const { servicePlans } = await import('@kc/db');
  const { PLAN_SEED } = await import('../commerce/plans.seed.js');
  await ctx.app.get(DB).insert(servicePlans).values(PLAN_SEED.map((p) => ({ ...p, grants: p.grants as unknown as object }))).onConflictDoNothing();
}

/** Simulate the gateway calling our webhook with a correctly signed event. */
export async function gatewayEvent(base: string, e: { id?: string; payment: string; status: string; amount: number; currency: string }, opts: { secret?: string; t?: number } = {}) {
  const { signPayload } = await import('../commerce/providers.js');
  const payload = JSON.stringify({ id: e.id ?? `evt_${crypto.randomUUID()}`, ...e });
  return new Client(base).req('POST', '/webhooks/payments/sandbox', JSON.parse(payload), { 'x-kc-signature': signPayload(opts.secret ?? 'whsec_test', payload, opts.t) });
}
