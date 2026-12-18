// Seed: service plans, the first admin, and (with --demo) sample internal jobs from the approved design.
//   pnpm db:seed                      plans + admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
//   pnpm db:seed -- --demo            also sample jobs (never run --demo in production)
import argon2 from 'argon2';
import { eq, sql } from 'drizzle-orm';
import { createDb, employers, jobs, servicePlans, users } from '@kc/db';
import { PLAN_SEED } from './commerce/plans.seed.js';
import { sampleJobs } from './seed.jobs.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const { db, pool } = createDb(url);

for (const p of PLAN_SEED) {
  await db.insert(servicePlans).values({ ...p, grants: p.grants as unknown as object })
    .onConflictDoUpdate({ target: servicePlans.code, set: { nameEn: p.nameEn, nameAr: p.nameAr, grants: p.grants as unknown as object, sort: p.sort } });
}
console.log(`plans: ${PLAN_SEED.length} (prices are kept if already set)`);

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;
if (email && password) {
  if (password.length < 12) throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters');
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (u) console.log(`admin: ${email} already exists (role ${u.role}); not changed`);
  else {
    await db.insert(users).values({ email, role: 'admin', passwordHash: await argon2.hash(password, { type: argon2.argon2id }), emailVerifiedAt: new Date() });
    console.log(`admin: created ${email}. Sign-in also needs the emailed code.`);
  }
} else console.log('admin: skipped (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD)');

if (process.argv.includes('--demo')) {
  if (process.env.NODE_ENV === 'production') throw new Error('--demo is not allowed in production');
  const CITY: Record<string, [string, string]> = { Dubai: ['AE', 'AED'], 'Abu Dhabi': ['AE', 'AED'], Riyadh: ['SA', 'SAR'], Jeddah: ['SA', 'SAR'], Doha: ['QA', 'QAR'], Manama: ['BH', 'BHD'], Muscat: ['OM', 'OMR'], Kuwait: ['KW', 'KWD'] };
  const LV: Record<string, 'entry' | 'mid' | 'senior' | 'leadership'> = { 'Entry-Level': 'entry', 'Mid-Level': 'mid', 'Senior Management': 'senior', Leadership: 'leadership' };
  const fn = (t: string) => /Nurse/.test(t) ? 'Healthcare' : /Accountant|Financ/.test(t) ? 'Finance' : /Sales|Customer/.test(t) ? 'Sales & Service' : /Engineer/.test(t) ? 'Engineering' : /HR/.test(t) ? 'Human Resources' : /Marketing/.test(t) ? 'Marketing' : /Strategy/.test(t) ? 'Strategy' : /Operat/.test(t) ? 'Operations' : /Technolog/.test(t) ? 'Technology' : /Supply/.test(t) ? 'Supply Chain' : 'General Management';
  const IND = ['Conglomerate', 'Energy', 'Banking & Finance', 'Real Estate', 'Healthcare', 'Technology', 'Retail', 'Logistics', 'Education', 'Government'];
  const raw: [string, string, string, string, number, [number, number] | null][] = [
    ['Staff Nurse – ICU', 'Mediclinic', 'Riyadh', 'Entry-Level', 1, [9, 12]], ['Graduate Engineer Trainee', 'ADNOC', 'Abu Dhabi', 'Entry-Level', 2, [12, 15]],
    ['Junior Accountant', 'Majid Al Futtaim', 'Dubai', 'Entry-Level', 1, [7, 9]], ['Customer Experience Executive', 'Qatar Airways', 'Doha', 'Entry-Level', 3, [6, 8]],
    ['HR Coordinator', 'Zain', 'Kuwait', 'Entry-Level', 2, [0.5, 0.7]], ['Sales Executive', 'Omantel', 'Muscat', 'Entry-Level', 4, [0.6, 0.8]],
    ['Senior Manager – Strategy', '', 'Manama', 'Mid-Level', 2, [2.4, 3.1]], ['VP – HR', 'NEOM', 'Riyadh', 'Senior Management', 5, [70, 90]],
    ['Senior Director – Marketing', '', 'Manama', 'Senior Management', 4, null], ['SVP – HR', 'Al-Futtaim Group', 'Abu Dhabi', 'Leadership', 1, [85, 110]],
    ['Director – Operations', 'GEMS Education', 'Abu Dhabi', 'Senior Management', 3, [55, 68]], ['Senior Director – Technology', '', 'Riyadh', 'Senior Management', 6, [60, 78]],
    ['Chief Financial Officer', '', 'Riyadh', 'Leadership', 2, null], ['Senior Director – Strategy', '', 'Doha', 'Senior Management', 7, [52, 64]],
    ['Chief Financial Officer', 'Agility Logistics', 'Jeddah', 'Leadership', 8, [95, 120]], ['Managing Director – Supply Chain', 'Investcorp', 'Riyadh', 'Leadership', 9, [90, 115]],
    ['Country Head – Marketing', '', 'Jeddah', 'Leadership', 4, [65, 80]], ['Head of Department – Marketing', 'Mubadala Capital', 'Doha', 'Senior Management', 2, [45, 58]],
    ['Lead Specialist – Marketing', 'Al-Futtaim Group', 'Riyadh', 'Mid-Level', 2, [22, 28]], ['Chief Operating Officer', 'Dubai Holding', 'Doha', 'Leadership', 5, null],
    ['Senior Manager – Marketing', 'Bapco', 'Dubai', 'Mid-Level', 1, [32, 40]], ['Country Head – HR', '', 'Riyadh', 'Leadership', 10, [70, 88]],
    ['VP – HR', 'Chalhoub Group', 'Manama', 'Senior Management', 1, [4.5, 5.8]], ['Finance Manager', 'Aramex', 'Dubai', 'Mid-Level', 1, [30, 38]],
  ];
  const DEMO = 'Khaleej Careers demo employer';
  const [had] = await db.select().from(employers).where(eq(employers.name, DEMO)).limit(1);
  const emp = had ?? (await db.insert(employers).values({ name: DEMO, kind: 'internal' }).returning())[0];
  let n = 0;
  for (const [i, [title, co, city, lvl, days, b]] of raw.entries()) {
    const [country, cur] = CITY[city]; const conf = !co; const f = fn(title);
    const desc = `${conf ? 'Our client, a leading regional group,' : co} is hiring a ${title} based in ${city}. You will lead the ${f.toLowerCase()} agenda across the business and shape its next phase of growth in the GCC.\n\nWhat you'll do\n- Set and own the ${f.toLowerCase()} strategy.\n- Lead and develop a high-performing team across multiple markets.\n- Partner with the executive committee on major decisions.\n\nWhat you bring\n- Significant experience in the GCC.\n- A track record of measurable impact at a comparable scale.\n\n(Sample role for the demo environment.)`;
    const r = await db.insert(jobs).values({
      id: `kc:demo-${i}`, origin: 'internal', employerId: emp.id, title, employer: co || 'Confidential client', displayEmployer: conf ? 'Confidential employer' : co,
      city, country, remote: i % 5 === 0, level: LV[lvl], func: f, industry: IND[i % IND.length], employmentType: i % 7 === 3 ? 'contract' : 'full-time',
      salaryMonthlyMin: b ? Math.round(b[0] * 1000) : null, salaryMonthlyMax: b ? Math.round(b[1] * 1000) : null, salaryCurrency: b ? cur : null,
      description: desc, postedAt: new Date(Date.now() - days * 86400_000), expiresAt: new Date(Date.now() + 60 * 86400_000), status: 'live',
    }).onConflictDoNothing().returning({ id: jobs.id });
    n += r.length;
  }
  for (const j of sampleJobs()) {
    const r = await db.insert(jobs).values({
      id: `kc:demo-${j.key}`, origin: 'internal', employerId: emp.id, title: j.title, employer: j.employer, displayEmployer: j.employer,
      city: j.city, country: j.country, remote: j.remote, level: j.level, func: j.func, industry: j.industry, employmentType: j.employmentType,
      salaryMonthlyMin: j.salaryMin, salaryMonthlyMax: j.salaryMax, salaryCurrency: j.currency, description: j.description,
      postedAt: new Date(Date.now() - j.ageDays * 86400_000 - n * 60_000), expiresAt: new Date(Date.now() + 60 * 86400_000), status: 'live',
    }).onConflictDoNothing().returning({ id: jobs.id });
    n += r.length;
  }
  console.log(`demo: ${n} sample internal jobs`);
}
await pool.end();
void sql;
