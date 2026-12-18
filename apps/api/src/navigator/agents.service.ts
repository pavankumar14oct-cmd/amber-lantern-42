import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import { agentRoles, agentRuns, jobAgents, notifications, seekerProfiles, users, type Db } from '@kc/db';
import { AuditService } from '../common/audit.service.js';
import { AppError, notFound } from '../common/errors.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';
import { EntitlementsService } from '../commerce/entitlements.service.js';
import { EmailService } from '../email/email.service.js';
import type { Locale } from '../email/templates.js';
import { ApplicationsService } from '../jobs/applications.service.js';
import { SeekerService } from '../seeker/seeker.service.js';

export const AGENT = { maxRoles: 8, maxAgentsPerUser: 3, maxAppliesPerRun: 15, maxAppliesPerDay: 25, lookbackDays: 30, sweepEveryMs: 3600_000, runEveryHours: 6 } as const;
export interface AgentInput { name: string; roles: string[]; countries: string[]; industry?: string | null }

/**
 * Career Navigator (HLD s05): paid job agents that apply on the seeker's behalf to matching jobs on Khaleej Careers only.
 * Guard per run: agent active, auto_apply consent, active career_navigator entitlement, CV on file; per job: unique application key.
 */
@Injectable()
export class AgentsService implements OnModuleInit {
  private log = new Logger('Navigator');
  constructor(@Inject(DB) private db: Db, private queues: QueueService, private ents: EntitlementsService, private seeker: SeekerService,
    private apps: ApplicationsService, private email: EmailService, private audit: AuditService) {}

  onModuleInit() {
    this.queues.register('agent.run', (d: { agentId: string }) => this.run(d.agentId), { concurrency: 4, defaults: { attempts: 3, backoff: { type: 'exponential', delay: 60_000 } } });
    this.queues.register('agent.sweep', () => this.sweep(), { concurrency: 1 });
  }
  bootstrap() { return this.queues.schedule('agent.sweep', 'agent-sweep', AGENT.sweepEveryMs); }

  private async guard(userId: string) {
    if (!(await this.seeker.hasConsent(userId, 'auto_apply'))) return 'consent_required:auto_apply';
    if (!(await this.ents.find(userId, 'career_navigator'))) return 'entitlement_required:career_navigator';
    return null;
  }

  private normRoles(roles: string[]) {
    const r = [...new Set(roles.map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean).map((x) => x.slice(0, 80)))];
    if (!r.length) throw new AppError('roles_required');
    if (r.length > AGENT.maxRoles) throw new AppError('too_many_roles', 400, { max: AGENT.maxRoles });
    return r;
  }

  async create(userId: string, i: AgentInput) {
    const why = await this.guard(userId);
    if (why) throw new AppError(why, 403);
    const roles = this.normRoles(i.roles);
    const [{ n }] = await this.db.select({ n: sql<number>`count(*)::int` }).from(jobAgents).where(and(eq(jobAgents.userId, userId), ne(jobAgents.status, 'deleted')));
    if (n >= AGENT.maxAgentsPerUser) throw new AppError('too_many_agents', 409, { max: AGENT.maxAgentsPerUser });
    const ent = await this.ents.require(userId, 'career_navigator');
    const id = await this.db.transaction(async (tx) => {
      const [a] = await tx.insert(jobAgents).values({ userId, entitlementId: ent.id, name: i.name, countries: [...new Set(i.countries)], industry: i.industry ?? null }).returning();
      await tx.insert(agentRoles).values(roles.map((title) => ({ agentId: a.id, title })));
      return a.id;
    });
    await this.audit.log({ actorId: userId, action: 'agent.create', entity: 'job_agent', entityId: id });
    await this.queues.enqueue('agent.run', { agentId: id }, { jobId: `agent-first-${id}` });
    return this.get(userId, id);
  }

  async get(userId: string, id: string) {
    const [a] = await this.db.select().from(jobAgents).where(and(eq(jobAgents.id, id), eq(jobAgents.userId, userId), ne(jobAgents.status, 'deleted')));
    if (!a) throw notFound('agent_not_found');
    const roles = await this.db.select({ title: agentRoles.title }).from(agentRoles).where(eq(agentRoles.agentId, id)).orderBy(asc(agentRoles.title));
    const runs = await this.db.select().from(agentRuns).where(eq(agentRuns.agentId, id)).orderBy(sql`${agentRuns.startedAt} desc`).limit(10);
    const { entitlementId: _e, ...rest } = a;
    return { ...rest, roles: roles.map((r) => r.title), runs };
  }

  async list(userId: string) {
    const rows = await this.db.select({ id: jobAgents.id }).from(jobAgents).where(and(eq(jobAgents.userId, userId), ne(jobAgents.status, 'deleted'))).orderBy(asc(jobAgents.createdAt));
    return Promise.all(rows.map((r) => this.get(userId, r.id)));
  }

  async update(userId: string, id: string, i: Partial<AgentInput> & { status?: 'active' | 'paused' }) {
    await this.get(userId, id);
    if (i.status === 'active') { const why = await this.guard(userId); if (why) throw new AppError(why, 403); }
    const roles = i.roles ? this.normRoles(i.roles) : null;
    await this.db.transaction(async (tx) => {
      const set: Partial<typeof jobAgents.$inferInsert> = { updatedAt: new Date() };
      if (i.name !== undefined) set.name = i.name;
      if (i.countries) set.countries = [...new Set(i.countries)];
      if (i.industry !== undefined) set.industry = i.industry;
      if (i.status) set.status = i.status;
      await tx.update(jobAgents).set(set).where(eq(jobAgents.id, id));
      if (roles) { await tx.delete(agentRoles).where(eq(agentRoles.agentId, id)); await tx.insert(agentRoles).values(roles.map((title) => ({ agentId: id, title }))); }
    });
    await this.audit.log({ actorId: userId, action: 'agent.update', entity: 'job_agent', entityId: id, meta: { status: i.status } });
    return this.get(userId, id);
  }

  async remove(userId: string, id: string) {
    await this.get(userId, id);
    await this.db.update(jobAgents).set({ status: 'deleted', updatedAt: new Date() }).where(eq(jobAgents.id, id));
    await this.audit.log({ actorId: userId, action: 'agent.delete', entity: 'job_agent', entityId: id });
  }

  /** Hourly: queue a run for each active agent not run in the last few hours. jobId makes double-queuing impossible. */
  async sweep() {
    const due = await this.db.select({ id: jobAgents.id }).from(jobAgents)
      .where(and(eq(jobAgents.status, 'active'), sql`(${jobAgents.lastRunAt} IS NULL OR ${jobAgents.lastRunAt} < now() - make_interval(hours => ${AGENT.runEveryHours}))`));
    const slot = Math.floor(Date.now() / (AGENT.runEveryHours * 3600_000));
    for (const a of due) await this.queues.enqueue('agent.run', { agentId: a.id }, { jobId: `agent-${a.id}-${slot}` });
    return { queued: due.length };
  }

  /** Candidate jobs: live internal jobs in the agent's countries (and industry), title matching any role, not yet applied to. */
  async matches(agentId: string, limit: number) {
    const r = await this.db.execute<{ id: string; title: string; display_employer: string; city: string | null; country: string | null }>(sql`
      SELECT j.id, j.title, j.display_employer, j.city, j.country FROM jobs j JOIN job_agents a ON a.id = ${agentId}
      WHERE j.status = 'live' AND j.origin = 'internal' AND j.expires_at > now()
        AND j.posted_at > now() - make_interval(days => ${AGENT.lookbackDays})
        AND j.country = ANY(a.countries)
        AND (a.industry IS NULL OR j.industry ILIKE a.industry)
        AND EXISTS (SELECT 1 FROM agent_roles r WHERE r.agent_id = a.id AND (
              j.title ILIKE '%' || r.title || '%' OR similarity(j.title, r.title) >= 0.45
              OR to_tsvector('simple', j.title) @@ plainto_tsquery('simple', r.title)))
        AND NOT EXISTS (SELECT 1 FROM applications ap WHERE ap.user_id = a.user_id AND ap.job_id = j.id)
      ORDER BY j.posted_at DESC LIMIT ${limit}`);
    return r.rows;
  }

  async run(agentId: string) {
    const [a] = await this.db.select().from(jobAgents).where(eq(jobAgents.id, agentId));
    if (!a || a.status !== 'active') return { skipped: 'agent_not_active' };
    const [run] = await this.db.insert(agentRuns).values({ agentId }).returning();
    const finish = async (v: { matched?: number; applied?: number; skipped?: Record<string, number>; error?: string }) => {
      await this.db.update(agentRuns).set({ ...v, finishedAt: new Date() }).where(eq(agentRuns.id, run.id));
      await this.db.update(jobAgents).set({ lastRunAt: new Date() }).where(eq(jobAgents.id, agentId));
    };
    const why = await this.guard(a.userId);
    if (why) {
      // Consent withdrawn or service expired: stop the agent rather than retry every hour.
      await this.db.update(jobAgents).set({ status: 'paused', updatedAt: new Date() }).where(eq(jobAgents.id, agentId));
      await this.db.insert(notifications).values({ userId: a.userId, kind: 'agent_paused', payload: { agentId, reason: why } });
      await finish({ error: why });
      return { skipped: why };
    }
    const [p] = await this.db.select({ defaultResumeId: seekerProfiles.defaultResumeId }).from(seekerProfiles).where(eq(seekerProfiles.userId, a.userId));
    if (!p?.defaultResumeId) { await finish({ error: 'resume_required' }); return { skipped: 'resume_required' }; }

    const [{ today }] = (await this.db.execute<{ today: number }>(sql`
      SELECT count(*)::int today FROM applications WHERE agent_id = ${agentId} AND created_at > now() - interval '1 day'`)).rows;
    const budget = Math.max(0, Math.min(AGENT.maxAppliesPerRun, AGENT.maxAppliesPerDay - today));
    const found = await this.matches(agentId, AGENT.maxAppliesPerRun + 10);
    const skipped: Record<string, number> = {};
    const bump = (k: string) => { skipped[k] = (skipped[k] ?? 0) + 1; };
    const applied: typeof found = [];
    for (const j of found) {
      if (applied.length >= budget) { bump('daily_cap'); continue; }
      // Re-check the agent between applications so a pause takes effect mid-run.
      const [s] = await this.db.select({ status: jobAgents.status }).from(jobAgents).where(eq(jobAgents.id, agentId));
      if (s.status !== 'active') { bump('agent_paused'); break; }
      try {
        const r = await this.apps.apply({ userId: a.userId, jobId: j.id, via: 'agent', agentId });
        if (r.created) applied.push(j); else bump('duplicate');
      } catch (e) { bump((e as { code?: string }).code ?? 'error'); }
    }
    await finish({ matched: found.length, applied: applied.length, skipped });
    if (applied.length) {
      const [u] = await this.db.select({ email: users.email, locale: users.locale }).from(users).where(eq(users.id, a.userId));
      const list = applied.map((j) => `- ${j.title}, ${j.display_employer}${j.city ? `, ${j.city}` : ''}`).join('\n');
      await this.db.insert(notifications).values({ userId: a.userId, kind: 'agent_applied', payload: { agentId, runId: run.id, jobIds: applied.map((j) => j.id) } });
      await this.email.sendTemplate(u.email, 'agent_applied', u.locale as Locale, { agent: a.name, count: applied.length, list }, `agent-run-${run.id}`);
    }
    this.log.log(`agent ${agentId}: matched ${found.length}, applied ${applied.length}`);
    return { matched: found.length, applied: applied.length, skipped };
  }

  /** Staff view: agents for a set of users (lead detail). */
  forUsers(userIds: string[]) {
    if (!userIds.length) return Promise.resolve([]);
    return this.db.select().from(jobAgents).where(and(inArray(jobAgents.userId, userIds), ne(jobAgents.status, 'deleted')));
  }
}
