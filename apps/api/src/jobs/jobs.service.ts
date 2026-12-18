import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gte, inArray, or, sql, type SQL } from 'drizzle-orm';
import { employers, employerUsers, jobs, type Db } from '@kc/db';
import { AuditService } from '../common/audit.service.js';
import { AppError, forbidden, notFound } from '../common/errors.js';
import { DB } from '../common/tokens.js';
import type { AuthUser } from '../common/auth.js';

export interface JobQuery {
  q?: string; country?: string[]; city?: string; level?: string[]; func?: string[]; industry?: string[];
  type?: string[]; remote?: boolean; salaryMin?: number; currency?: string; page: number; pageSize: number; sort: 'relevance' | 'newest';
}

/** Public projection: never exposes the real employer of a confidential or ingested-anonymised job. */
export const PUBLIC = {
  id: jobs.id, title: jobs.title, titleAr: jobs.titleAr, employer: jobs.displayEmployer, city: jobs.city, country: jobs.country,
  remote: jobs.remote, level: jobs.level, func: jobs.func, industry: jobs.industry, employmentType: jobs.employmentType,
  salaryMonthlyMin: jobs.salaryMonthlyMin, salaryMonthlyMax: jobs.salaryMonthlyMax, salaryCurrency: jobs.salaryCurrency,
  postedAt: jobs.postedAt, expiresAt: jobs.expiresAt, origin: jobs.origin,
  // Link back to the original posting only when the employer is shown; a confidential job's URL would reveal it.
  sourceUrl: sql<string | null>`CASE WHEN ${jobs.displayEmployer} = ${jobs.employer} THEN ${jobs.url} END`,
};

export type InternalJobInput = {
  employerId: string; title: string; titleAr?: string | null; displayEmployer?: string | null; city?: string | null; country: string;
  remote?: boolean; level: 'entry' | 'mid' | 'senior' | 'leadership'; func: string; industry?: string | null; employmentType: string;
  salaryMonthlyMin?: number | null; salaryMonthlyMax?: number | null; salaryCurrency?: string | null; description: string; descriptionAr?: string | null;
  expiresAt?: Date; status?: 'draft' | 'live';
};

@Injectable()
export class JobsService {
  constructor(@Inject(DB) private db: Db, private audit: AuditService) {}

  liveFilter(): SQL { return and(eq(jobs.status, 'live'), sql`${jobs.expiresAt} > now()`)!; }

  /** The search filters (everything but the text query), shared with the match list. */
  filters(q: Omit<JobQuery, 'q' | 'page' | 'pageSize' | 'sort'>): (SQL | undefined)[] {
    const where: (SQL | undefined)[] = [];
    if (q.country?.length) where.push(inArray(jobs.country, q.country));
    if (q.city) where.push(sql`lower(${jobs.city}) = lower(${q.city})`);
    if (q.level?.length) where.push(inArray(jobs.level, q.level as never[]));
    if (q.func?.length) where.push(inArray(jobs.func, q.func));
    if (q.industry?.length) where.push(inArray(jobs.industry, q.industry));
    if (q.type?.length) where.push(inArray(jobs.employmentType, q.type));
    if (q.remote) where.push(eq(jobs.remote, true));
    if (q.salaryMin) {
      where.push(gte(sql`coalesce(${jobs.salaryMonthlyMax}, ${jobs.salaryMonthlyMin})`, q.salaryMin));
      if (q.currency) where.push(eq(jobs.salaryCurrency, q.currency));
    }
    return where;
  }

  async search(q: JobQuery) {
    const where: (SQL | undefined)[] = [this.liveFilter()];
    const term = q.q?.trim().slice(0, 100);
    let rank: SQL | undefined;
    if (term) {
      // Full-text across EN/AR title, employer and description, plus pg_trgm for typos in titles.
      const tsq = sql`websearch_to_tsquery('simple', ${term})`;
      where.push(or(sql`${jobs.search} @@ ${tsq}`, sql`${jobs.title} % ${term}`, sql`${jobs.titleAr} ILIKE ${'%' + term + '%'}`));
      rank = sql`ts_rank(${jobs.search}, ${tsq}) + similarity(${jobs.title}, ${term})`;
    }
    where.push(...this.filters(q));
    const cond = and(...where);
    const order = rank && q.sort === 'relevance' ? [desc(rank), desc(jobs.postedAt)] : [desc(jobs.postedAt)];
    const [items, [{ total }], facets] = await Promise.all([
      this.db.select(PUBLIC).from(jobs).where(cond).orderBy(...order).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
      this.db.select({ total: sql<number>`count(*)::int` }).from(jobs).where(cond),
      this.facets(cond!),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize, facets };
  }

  private async facets(cond: SQL) {
    const count = (col: SQL | { name: string }) => this.db.select({ value: sql<string>`${col}`, n: sql<number>`count(*)::int` }).from(jobs).where(cond).groupBy(sql`1`).orderBy(desc(sql`2`)).limit(30);
    const [country, level, func, industry] = await Promise.all([count(sql`${jobs.country}`), count(sql`${jobs.level}`), count(sql`${jobs.func}`), count(sql`${jobs.industry}`)]);
    return { country, level, func, industry };
  }

  async publicJob(id: string) {
    const [j] = await this.db.select({ ...PUBLIC, description: jobs.description, descriptionAr: jobs.descriptionAr }).from(jobs).where(and(eq(jobs.id, id), this.liveFilter()));
    if (!j) throw notFound('job_not_found');
    return j;
  }

  async similar(id: string, limit = 4) {
    const [j] = await this.db.select({ func: jobs.func, level: jobs.level, country: jobs.country }).from(jobs).where(eq(jobs.id, id));
    if (!j) return [];
    return this.db.select(PUBLIC).from(jobs)
      .where(and(this.liveFilter(), sql`${jobs.id} <> ${id}`, or(eq(jobs.func, j.func), eq(jobs.level, j.level))))
      .orderBy(desc(sql`(${jobs.func} = ${j.func})::int + (${jobs.country} = ${j.country})::int`), desc(jobs.postedAt)).limit(limit);
  }

  // ----- Staff / internal employer operations -----

  /** Staff may manage jobs of internal employers they belong to; admin manages all. */
  async assertEmployerAccess(user: AuthUser, employerId: string) {
    if (user.role === 'admin') return;
    const [m] = await this.db.select().from(employerUsers).where(and(eq(employerUsers.employerId, employerId), eq(employerUsers.userId, user.id)));
    if (!m) throw forbidden('not_employer_member');
  }

  async createInternal(user: AuthUser, i: InternalJobInput) {
    await this.assertEmployerAccess(user, i.employerId);
    const [emp] = await this.db.select().from(employers).where(eq(employers.id, i.employerId));
    if (!emp) throw notFound('employer_not_found');
    const now = new Date();
    const [j] = await this.db.insert(jobs).values({
      id: `kc:${crypto.randomUUID()}`, origin: 'internal', employerId: emp.id, title: i.title, titleAr: i.titleAr ?? null,
      employer: emp.name, displayEmployer: i.displayEmployer ?? (emp.confidential ? 'Confidential employer' : emp.name),
      city: i.city ?? null, country: i.country, remote: i.remote ?? false, level: i.level, func: i.func, industry: i.industry ?? emp.industry,
      employmentType: i.employmentType, salaryMonthlyMin: i.salaryMonthlyMin ?? null, salaryMonthlyMax: i.salaryMonthlyMax ?? null,
      salaryCurrency: i.salaryCurrency ?? null, description: i.description, descriptionAr: i.descriptionAr ?? null,
      postedAt: now, expiresAt: i.expiresAt ?? new Date(now.getTime() + 30 * 86400_000), status: i.status ?? 'live', createdBy: user.id,
    }).returning();
    await this.audit.log({ actorId: user.id, action: 'job.create', entity: 'job', entityId: j.id });
    return j;
  }

  async updateInternal(user: AuthUser, id: string, patch: Partial<Omit<InternalJobInput, 'status'>> & { status?: 'draft' | 'live' | 'closed' }) {
    const [j] = await this.db.select().from(jobs).where(eq(jobs.id, id));
    if (!j) throw notFound('job_not_found');
    if (j.origin !== 'internal' || !j.employerId) throw new AppError('job_not_editable');
    await this.assertEmployerAccess(user, j.employerId);
    const { employerId: _ignore, ...p } = patch;
    const rest = { ...p, displayEmployer: p.displayEmployer === null ? j.employer : p.displayEmployer };
    const [u] = await this.db.update(jobs).set(rest).where(eq(jobs.id, id)).returning();
    await this.audit.log({ actorId: user.id, action: 'job.update', entity: 'job', entityId: id, meta: { fields: Object.keys(rest) } });
    return u;
  }

  /** Held ingested jobs awaiting a person's decision (pipeline quality score under 60). */
  heldQueue(limit = 100) {
    return this.db.select().from(jobs).where(eq(jobs.status, 'held')).orderBy(desc(jobs.firstSeenAt)).limit(limit);
  }

  async review(user: AuthUser, id: string, decision: 'live' | 'rejected') {
    const [j] = await this.db.update(jobs).set({ status: decision, reviewedBy: user.id }).where(and(eq(jobs.id, id), eq(jobs.status, 'held'))).returning({ id: jobs.id });
    if (!j) throw notFound('job_not_held');
    await this.audit.log({ actorId: user.id, action: `job.review.${decision}`, entity: 'job', entityId: id });
    return { id, status: decision };
  }

  /** Staff see scraped jobs and the internal jobs of employers they are assigned to; admins see everything. */
  private staffScope(user: AuthUser): SQL | undefined {
    if (user.role === 'admin') return undefined;
    return or(eq(jobs.origin, 'ingested'), inArray(jobs.employerId, this.db.select({ id: employerUsers.employerId }).from(employerUsers).where(eq(employerUsers.userId, user.id))));
  }

  async staffGet(user: AuthUser, id: string) {
    const [j] = await this.db.select().from(jobs).where(and(eq(jobs.id, id), this.staffScope(user)));
    if (!j) throw notFound('job_not_found');
    return j;
  }

  staffList(user: AuthUser, filter: { status?: string; employerId?: string; q?: string; origin?: string }, limit = 200) {
    const w: (SQL | undefined)[] = [this.staffScope(user)];
    if (filter.origin === 'internal' || filter.origin === 'ingested') w.push(eq(jobs.origin, filter.origin));
    if (filter.status) w.push(eq(jobs.status, filter.status as never));
    if (filter.employerId) w.push(eq(jobs.employerId, filter.employerId));
    if (filter.q) w.push(sql`${jobs.title} ILIKE ${'%' + filter.q + '%'}`);
    return this.db.select().from(jobs).where(and(...w)).orderBy(desc(jobs.postedAt)).limit(limit);
  }
}
