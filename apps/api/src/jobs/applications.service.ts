import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { applicationHistory, applications, employerUsers, jobs, leads, resumes, seekerProfiles, users, type Db } from '@kc/db';
import type { AuthUser } from '../common/auth.js';
import { AuditService } from '../common/audit.service.js';
import { AppError, conflict, forbidden, notFound } from '../common/errors.js';
import { OutboxService } from '../common/outbox.service.js';
import { DB } from '../common/tokens.js';
import { EmailService } from '../email/email.service.js';
import type { Locale } from '../email/templates.js';

type Status = typeof applications.$inferSelect['status'];
const FLOW: Record<Status, Status[]> = {
  applied: ['viewed', 'shortlisted', 'rejected', 'withdrawn'],
  viewed: ['shortlisted', 'rejected', 'withdrawn'],
  shortlisted: ['interview', 'rejected', 'withdrawn'],
  interview: ['offer', 'rejected', 'withdrawn'],
  offer: ['hired', 'rejected', 'withdrawn'],
  hired: [], rejected: [], withdrawn: [],
};

export interface ApplyInput { userId: string; jobId: string; resumeId?: string; resumeVersionId?: string; note?: string; via?: 'manual' | 'agent' | 'staff' | 'swipe'; agentId?: string; actorId?: string }

@Injectable()
export class ApplicationsService {
  constructor(@Inject(DB) private db: Db, private outbox: OutboxService, private email: EmailService, private audit: AuditService) {}

  /**
   * Save application and CV against the job (HLD s06). The unique (user, job) index is the
   * "application key": a repeat or a retried agent run can never create a second application.
   */
  async apply(i: ApplyInput): Promise<{ id: string; created: boolean }> {
    const [job] = await this.db.select().from(jobs).where(and(eq(jobs.id, i.jobId), eq(jobs.status, 'live'), sql`${jobs.expiresAt} > now()`));
    if (!job) throw notFound('job_not_found');
    const [profile] = await this.db.select().from(seekerProfiles).where(eq(seekerProfiles.userId, i.userId));
    const resumeId = i.resumeId ?? profile?.defaultResumeId ?? null;
    if (!resumeId) throw new AppError('resume_required');
    const [cv] = await this.db.select().from(resumes).where(and(eq(resumes.id, resumeId), eq(resumes.userId, i.userId), sql`${resumes.deletedAt} IS NULL`));
    if (!cv) throw notFound('resume_not_found');
    if (cv.scanStatus === 'infected') throw new AppError('resume_rejected');

    const result = await this.db.transaction(async (tx) => {
      const ins = await tx.insert(applications).values({
        userId: i.userId, jobId: job.id, resumeId, resumeVersionId: i.resumeVersionId ?? null, via: i.via ?? 'manual', agentId: i.agentId ?? null, note: i.note ?? null,
      }).onConflictDoNothing({ target: [applications.userId, applications.jobId] }).returning({ id: applications.id });
      if (!ins.length) return null;
      await tx.insert(applicationHistory).values({ applicationId: ins[0].id, toStatus: 'applied', actorId: i.actorId ?? i.userId, note: i.via === 'agent' ? 'Career Navigator' : null });
      const [u] = await tx.select({ email: users.email }).from(users).where(eq(users.id, i.userId));
      await this.outbox.add(tx, 'crm.lead', { userId: i.userId, email: u.email, name: profile?.fullName, source: 'application', detail: { jobId: job.id, title: job.title, applicationId: ins[0].id, via: i.via ?? 'manual' } });
      return ins[0].id;
    });
    if (!result) {
      if (i.via === 'agent') {
        const [x] = await this.db.select({ id: applications.id }).from(applications).where(and(eq(applications.userId, i.userId), eq(applications.jobId, job.id)));
        return { id: x.id, created: false };
      }
      throw conflict('already_applied');
    }
    await this.outbox.kick();
    if (i.via !== 'agent') {
      const [u] = await this.db.select({ email: users.email, locale: users.locale }).from(users).where(eq(users.id, i.userId));
      await this.email.sendTemplate(u.email, 'application_received', u.locale as Locale, { title: job.title, employer: job.displayEmployer }, `app-${result}`);
    }
    return { id: result, created: true };
  }

  mine(userId: string) {
    return this.db.select({ id: applications.id, status: applications.status, via: applications.via, createdAt: applications.createdAt, updatedAt: applications.updatedAt,
      job: { id: jobs.id, title: jobs.title, employer: jobs.displayEmployer, city: jobs.city, country: jobs.country } })
      .from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).where(eq(applications.userId, userId)).orderBy(desc(applications.createdAt));
  }

  async withdraw(userId: string, id: string) {
    const [a] = await this.db.select().from(applications).where(and(eq(applications.id, id), eq(applications.userId, userId)));
    if (!a) throw notFound('application_not_found');
    return this.transition(a, 'withdrawn', userId);
  }

  // ----- Staff access: admin sees all; staff see jobs of their internal employers and applicants whose lead they own. -----
  private staffScope(user: AuthUser) {
    if (user.role === 'admin') return undefined;
    return or(
      inArray(jobs.employerId, this.db.select({ id: employerUsers.employerId }).from(employerUsers).where(eq(employerUsers.userId, user.id))),
      inArray(applications.userId, this.db.select({ id: leads.userId }).from(leads).where(eq(leads.ownerId, user.id)) as never),
    );
  }

  staffList(user: AuthUser, f: { jobId?: string; status?: string; team?: boolean }, limit = 200) {
    return this.db.select({
      id: applications.id, status: applications.status, via: applications.via, createdAt: applications.createdAt, note: applications.note,
      job: { id: jobs.id, title: jobs.title, employer: jobs.employer, origin: jobs.origin }, applicant: { id: users.id, email: users.email, name: seekerProfiles.fullName, headline: seekerProfiles.headline },
      resumeId: applications.resumeId,
    }).from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).innerJoin(users, eq(users.id, applications.userId)).leftJoin(seekerProfiles, eq(seekerProfiles.userId, users.id))
      .where(and(this.staffScope(user), f.jobId ? eq(applications.jobId, f.jobId) : undefined, f.status ? eq(applications.status, f.status as Status) : undefined,
        // Team queue: applications to scraped jobs, which our team sends on the candidate's behalf.
        f.team ? and(eq(jobs.origin, 'ingested'), eq(applications.status, 'applied')) : undefined))
      .orderBy(desc(applications.createdAt)).limit(limit);
  }

  async staffGet(user: AuthUser, id: string) {
    const [a] = await this.db.select({ a: applications }).from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).where(and(eq(applications.id, id), this.staffScope(user)));
    if (!a) throw notFound('application_not_found'); // same answer whether it exists or not
    const history = await this.db.select().from(applicationHistory).where(eq(applicationHistory.applicationId, id)).orderBy(applicationHistory.id);
    return { ...a.a, history };
  }

  async staffTransition(user: AuthUser, id: string, to: Status, note?: string) {
    const a = await this.staffGet(user, id);
    if (to === 'withdrawn') throw forbidden('only_seeker_can_withdraw');
    return this.transition(a, to, user.id, note);
  }

  private async transition(a: typeof applications.$inferSelect, to: Status, actorId: string, note?: string) {
    if (!FLOW[a.status].includes(to)) throw new AppError('invalid_transition', 409, { from: a.status, to });
    await this.db.transaction(async (tx) => {
      const upd = await tx.update(applications).set({ status: to, updatedAt: new Date() }).where(and(eq(applications.id, a.id), eq(applications.status, a.status))).returning({ id: applications.id });
      if (!upd.length) throw conflict('stale_status');
      await tx.insert(applicationHistory).values({ applicationId: a.id, fromStatus: a.status, toStatus: to, actorId, note: note ?? null });
    });
    await this.audit.log({ actorId, action: 'application.status', entity: 'application', entityId: a.id, meta: { from: a.status, to } });
    return { id: a.id, status: to };
  }
}
