import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { aiRequests, jobs, notifications, resumes, resumeVersions, users, type Db } from '@kc/db';
import { config } from '../config.js';
import { AppError, forbidden, notFound, tooMany } from '../common/errors.js';
import { QueueService } from '../common/queue.service.js';
import { RateLimiter } from '../common/rate-limit.js';
import { DB } from '../common/tokens.js';
import { EntitlementsService } from '../commerce/entitlements.service.js';
import { EmailService } from '../email/email.service.js';
import type { Locale } from '../email/templates.js';
import { SeekerService } from '../seeker/seeker.service.js';
import { buildPrompt, checkFacts, PROMPT_VERSION, SCHEMAS, type AiKind } from './prompts.js';
import { AiInvalidOutput, AiRefusal, costMicroUsd, makeAiProvider, models } from './provider.js';

export interface AiInput { resumeId: string; jobId?: string | null; locale: 'en' | 'ar'; entitlementId?: string | null }

/**
 * AI CV services (HLD s04): consent + entitlement -> orchestration -> model -> validation -> persist result and usage.
 * Tailoring is paid-only. Whether summaries and cover emails stay free is an open client decision (AI_FREE_DRAFTS, default on with a daily limit).
 */
@Injectable()
export class AiService implements OnModuleInit {
  private log = new Logger('AI');
  provider = makeAiProvider();
  constructor(@Inject(DB) private db: Db, private queues: QueueService, private ents: EntitlementsService, private seeker: SeekerService,
    private email: EmailService, private rl: RateLimiter) {}

  onModuleInit() {
    this.queues.register('ai.run', (d: { requestId: string }) => this.run(d.requestId), { concurrency: 4, defaults: { attempts: 3, backoff: { type: 'exponential', delay: 20_000 } } });
  }

  private freeDrafts() { return process.env.AI_FREE_DRAFTS !== '0'; }

  async monthSpendMicroUsd() {
    const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
    const [r] = await this.db.select({ s: sql<number>`coalesce(sum(${aiRequests.costMicroUsd}), 0)::bigint` }).from(aiRequests).where(gte(aiRequests.createdAt, start));
    return Number(r.s);
  }

  async request(userId: string, kind: AiKind, i: Omit<AiInput, 'entitlementId'>) {
    if (!(await this.seeker.hasConsent(userId, 'ai_processing'))) throw forbidden('consent_required:ai_processing');
    const [cv] = await this.db.select().from(resumes).where(and(eq(resumes.id, i.resumeId), eq(resumes.userId, userId), isNull(resumes.deletedAt)));
    if (!cv) throw notFound('resume_not_found');
    if (!cv.extractedText) throw new AppError('resume_text_unavailable', 409);
    if (kind === 'tailor_cv' && !i.jobId) throw new AppError('job_required');
    if (i.jobId) {
      const [j] = await this.db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, i.jobId));
      if (!j) throw notFound('job_not_found');
    }
    // Monthly spending cap across the platform (HLD s04): stop before the provider bill exceeds it.
    if ((await this.monthSpendMicroUsd()) >= config().AI_MONTHLY_CAP_USD * 1_000_000) throw new AppError('ai_monthly_cap_reached', 503);

    let entitlementId: string | null = null;
    if (kind === 'tailor_cv' || !this.freeDrafts()) entitlementId = await this.ents.consume(userId, 'ai_cv_tailoring');
    else {
      const r = await this.rl.hit(`ai:free:${userId}`, 10, 86400);
      if (!r.ok) throw tooMany('ai_daily_limit', r.retryAfterSec);
    }
    const m = models();
    const [row] = await this.db.insert(aiRequests).values({
      userId, kind, provider: this.provider.name, model: kind === 'tailor_cv' ? m.quality : m.economy, promptVersion: PROMPT_VERSION[kind],
      input: { resumeId: i.resumeId, jobId: i.jobId ?? null, locale: i.locale, entitlementId },
    }).returning();
    await this.queues.enqueue('ai.run', { requestId: row.id }, { jobId: `ai-${row.id}` });
    return this.get(userId, row.id);
  }

  async run(requestId: string) {
    const [r] = await this.db.select().from(aiRequests).where(eq(aiRequests.id, requestId));
    if (!r || !r.userId || r.status === 'succeeded' || r.status === 'rejected') return; // userId null = platform job (job_rewrite), not run here
    const userId = r.userId;
    const input = r.input as AiInput;
    await this.db.update(aiRequests).set({ status: 'running' }).where(eq(aiRequests.id, r.id));
    const [cv] = await this.db.select().from(resumes).where(eq(resumes.id, input.resumeId));
    const [job] = input.jobId ? await this.db.select().from(jobs).where(eq(jobs.id, input.jobId)) : [];
    const jobText = job ? `${job.title}\n${job.displayEmployer}, ${job.city ?? ''} ${job.country ?? ''}\n\n${job.description}` : null;
    const kind = r.kind as AiKind;
    const p = buildPrompt(kind, cv.extractedText ?? '', jobText, input.locale);
    try {
      const res = await this.provider.run({ model: r.model, system: p.system, user: p.user, schema: SCHEMAS[kind] as never, quality: kind === 'tailor_cv' });
      const cost = costMicroUsd(res.model, res.inputTokens, res.outputTokens);
      const problems = checkFacts(kind, res.output, cv.extractedText ?? '');
      if (problems.length) {
        await this.fail(r.id, input, 'rejected', `validation: ${problems.join('; ')}`, { inputTokens: res.inputTokens, outputTokens: res.outputTokens, costMicroUsd: cost });
        return;
      }
      const vKind = kind === 'tailor_cv' ? 'tailored' : kind;
      const [v] = await this.db.insert(resumeVersions).values({ resumeId: cv.id, userId: userId, kind: vKind, jobId: input.jobId ?? null, content: res.output as object, aiRequestId: r.id }).returning();
      await this.db.update(aiRequests).set({ status: 'succeeded', model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens, costMicroUsd: cost, finishedAt: new Date() }).where(eq(aiRequests.id, r.id));
      await this.db.insert(notifications).values({ userId: userId, kind: 'ai_ready', payload: { requestId: r.id, versionId: v.id, kind } });
      const [u] = await this.db.select({ email: users.email, locale: users.locale }).from(users).where(eq(users.id, userId));
      const label = { tailor_cv: 'tailored CV', summary: 'profile summary', cover_email: 'cover email' }[kind];
      await this.email.sendTemplate(u.email, 'ai_ready', u.locale as Locale, { kind: label, url: `${config().APP_URL}/dashboard/cv-tools?request=${r.id}` }, `ai-ready-${r.id}`);
    } catch (e) {
      if (e instanceof AiRefusal || e instanceof AiInvalidOutput) { await this.fail(r.id, input, 'failed', (e as Error).message); return; }
      // Transient (network, 5xx after SDK retries): let the queue retry; mark failed + refund only on the last attempt.
      await this.db.update(aiRequests).set({ status: 'queued', error: (e as Error).message.slice(0, 500) }).where(eq(aiRequests.id, r.id));
      throw e;
    }
  }

  private async fail(id: string, input: AiInput, status: 'failed' | 'rejected', error: string, usage: { inputTokens?: number; outputTokens?: number; costMicroUsd?: number } = {}) {
    this.log.warn(`ai ${id} ${status}: ${error}`);
    await this.db.update(aiRequests).set({ status, error: error.slice(0, 500), finishedAt: new Date(), ...usage }).where(eq(aiRequests.id, id));
    if (input.entitlementId) await this.ents.refund(input.entitlementId); // the seeker does not pay for output we would not show
  }

  async get(userId: string, id: string) {
    const [r] = await this.db.select({ id: aiRequests.id, kind: aiRequests.kind, status: aiRequests.status, createdAt: aiRequests.createdAt, finishedAt: aiRequests.finishedAt, input: aiRequests.input })
      .from(aiRequests).where(and(eq(aiRequests.id, id), eq(aiRequests.userId, userId)));
    if (!r) throw notFound('ai_request_not_found');
    const [v] = await this.db.select().from(resumeVersions).where(eq(resumeVersions.aiRequestId, id));
    const { entitlementId: _e, ...input } = r.input as AiInput;
    return { ...r, input, result: v ? { versionId: v.id, content: v.content } : null };
  }

  list(userId: string) {
    return this.db.select({ id: aiRequests.id, kind: aiRequests.kind, status: aiRequests.status, createdAt: aiRequests.createdAt })
      .from(aiRequests).where(eq(aiRequests.userId, userId)).orderBy(desc(aiRequests.createdAt)).limit(50);
  }

  async usage() {
    const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
    const rows = await this.db.select({ kind: aiRequests.kind, model: aiRequests.model, status: aiRequests.status, n: sql<number>`count(*)::int`,
      inTok: sql<number>`coalesce(sum(${aiRequests.inputTokens}),0)::int`, outTok: sql<number>`coalesce(sum(${aiRequests.outputTokens}),0)::int`,
      costUsd: sql<number>`round(coalesce(sum(${aiRequests.costMicroUsd}),0) / 1e6, 4)::float` })
      .from(aiRequests).where(gte(aiRequests.createdAt, start)).groupBy(aiRequests.kind, aiRequests.model, aiRequests.status);
    return { month: start.toISOString().slice(0, 7), capUsd: config().AI_MONTHLY_CAP_USD, spentUsd: (await this.monthSpendMicroUsd()) / 1e6, rows };
  }
}
