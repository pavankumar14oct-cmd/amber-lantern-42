import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { aiRequests, jobs, type Db } from '@kc/db';
import { AiService } from '../ai/ai.service.js';
import { AiInvalidOutput, AiRefusal, costMicroUsd, models } from '../ai/provider.js';
import { config } from '../config.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';

export const REWRITE_PROMPT_VERSION = 'job_rewrite.v1';
const Out = z.object({
  en: z.string().min(30).max(6000),
  ar: z.string().max(8000),
});
type Out = z.infer<typeof Out>;

const SYSTEM = `You rewrite job advertisements for Khaleej Careers, a GCC job board.
Write the ad again in your own words so it does not copy the original wording, sentence by sentence.
Rules:
- Keep every fact in the original: duties, requirements, years of experience, qualifications, location, salary, benefits, working pattern.
- Add nothing that is not in the original. No invented benefits, numbers, team sizes, technologies or company claims.
- Remove all contact details, links and instructions to email, call or message anyone. Candidates apply through Khaleej Careers.
- If the employer is marked confidential, never name it; write "the company".
- Plain text only. Layout: one short overview paragraph, then these headings on their own line, each followed by "- " bullet lines:
  "What you'll do", "What you'll bring", and "What's on offer" only when the original mentions pay or benefits.
- At most 350 words. Clear, neutral, professional British English.
Also give the same ad in Modern Standard Arabic ("ar"), same facts and layout, with the headings
"ما ستقوم به", "ما نبحث عنه" and "ما نقدمه". Keep numbers as Western digits.`;

const CONTACT = /[\w.+-]+@[\w-]+\.[\w.-]+|https?:\/\/|www\.|(?:\+|00)\d[\d\s-]{7,}\d|\b\d{9,}\b|whats ?app|واتس/i;
const toWestern = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** Numbers that the rewrite may use: everything in the source text and the structured fields. */
const numbersIn = (s: string) => new Set((toWestern(s).replace(/(\d),(\d{3})/g, '$1$2').match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n))));

/** Checks a rewrite against its source. Returns the reason it is unsafe, or null. */
export function checkRewrite(o: Out, source: string, ctx: { employer: string; confidential: boolean; extra: string }): string | null {
  const allowed = numbersIn(`${source}\n${ctx.extra}`);
  for (const [lang, text] of [['en', o.en], ['ar', o.ar]] as const) {
    if (!text) continue;
    if (CONTACT.test(text)) return `${lang}_contact_details`;
    const extra = [...numbersIn(text)].filter((n) => !allowed.has(n));
    if (extra.length) return `${lang}_new_numbers:${extra.slice(0, 5).join(',')}`;
    if (ctx.confidential && ctx.employer.length > 2 && text.toLowerCase().includes(ctx.employer.toLowerCase())) return `${lang}_names_confidential_employer`;
  }
  const ratio = o.en.length / Math.max(source.length, 1);
  if (source.length > 400 && ratio < 0.25) return 'en_too_short';
  return null;
}

/**
 * Rewrites scraped job ads in our own words (English and Arabic) so the site does not mirror the source sites.
 * The employer's text stays in description_source for staff; the site shows the rewrite once it passes the checks.
 */
@Injectable()
export class RewriteService implements OnModuleInit {
  private log = new Logger('JobRewrite');
  constructor(@Inject(DB) private db: Db, private queues: QueueService, private ai: AiService) {}

  onModuleInit() {
    this.queues.register('jobs.rewrite', () => this.sweep(), { concurrency: 1 });
  }
  async bootstrap() { await this.queues.schedule('jobs.rewrite', 'rewrite', 30 * 60_000); }
  /** Called after each ingestion run so new jobs are rewritten soon after they arrive. */
  async kick() { await this.queues.enqueue('jobs.rewrite', {}, { jobId: `rewrite-${Math.floor(Date.now() / 300_000)}` }); }

  private async rewrittenToday() {
    const r = await this.db.execute<{ n: number }>(sql`select count(*)::int n from ai_requests where kind='job_rewrite' and created_at > now() - interval '1 day'`);
    return r.rows[0].n;
  }

  /** Rewrites up to `limit` live or held scraped jobs whose text is new or changed. */
  async sweep(limit = 40) {
    if (config().AI_REWRITE_PER_DAY <= 0) return { rewritten: 0, skipped: 'disabled' };
    // The offline stand-in only reorders sentences; never let it replace real ads in production.
    if (this.ai.provider.name === 'stub' && config().NODE_ENV === 'production') return { rewritten: 0, skipped: 'no_ai_provider' };
    const todo = await this.db.execute<{ id: string; title: string; employer: string; display_employer: string; description_source: string; city: string | null; country: string | null; salary_monthly_min: number | null; salary_monthly_max: number | null; salary_currency: string | null }>(sql`
      select id, title, employer, display_employer, description_source, city, country, salary_monthly_min, salary_monthly_max, salary_currency
      from jobs
      where origin = 'ingested' and status in ('live','held') and description_source is not null
        and rewrite_hash is distinct from md5(description_source)
        and (rewrite_error is null or rewritten_at < now() - interval '1 day')
      order by first_seen_at desc limit ${limit}`);
    let done = 0, failed = 0;
    for (const j of todo.rows) {
      if ((await this.rewrittenToday()) >= config().AI_REWRITE_PER_DAY) return { rewritten: done, failed, stopped: 'daily_limit' };
      if ((await this.ai.monthSpendMicroUsd()) >= config().AI_MONTHLY_CAP_USD * 1_000_000) return { rewritten: done, failed, stopped: 'monthly_cap' };
      (await this.rewriteOne(j)) ? done++ : failed++;
    }
    if (todo.rows.length) this.log.log(`rewrote ${done}, failed ${failed}`);
    return { rewritten: done, failed };
  }

  async rewriteOne(j: { id: string; title: string; employer: string; display_employer: string; description_source: string; city: string | null; country: string | null; salary_monthly_min: number | null; salary_monthly_max: number | null; salary_currency: string | null }) {
    const confidential = j.display_employer !== j.employer;
    const extra = [j.title, j.city, j.salary_monthly_min, j.salary_monthly_max].filter((x) => x != null).join(' ');
    const user = [
      `<job>`, `Title: ${j.title}`, `Employer: ${confidential ? 'CONFIDENTIAL (do not name)' : j.employer}`,
      `Location: ${[j.city, j.country].filter(Boolean).join(', ') || 'not stated'}`,
      j.salary_monthly_min ? `Monthly salary: ${j.salary_monthly_min}-${j.salary_monthly_max} ${j.salary_currency ?? ''}` : '',
      `Original ad:`, j.description_source.slice(0, 12000), `</job>`,
    ].filter(Boolean).join('\n');
    const model = models().economy;
    const [req] = await this.db.insert(aiRequests).values({ userId: null, kind: 'job_rewrite', provider: this.ai.provider.name, model, promptVersion: REWRITE_PROMPT_VERSION, status: 'running', input: { jobId: j.id } }).returning({ id: aiRequests.id });
    const hash = sql`md5(${jobs.descriptionSource})`;
    try {
      const res = await this.ai.provider.run({ model, system: SYSTEM, user, schema: Out, quality: false });
      const cost = costMicroUsd(res.model, res.inputTokens, res.outputTokens);
      const usage = { model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens, costMicroUsd: cost, finishedAt: new Date() };
      const problem = checkRewrite(res.output, j.description_source, { employer: j.employer, confidential, extra });
      if (problem) {
        await this.db.update(aiRequests).set({ ...usage, status: 'rejected', error: problem }).where(eq(aiRequests.id, req.id));
        await this.db.update(jobs).set({ rewriteError: problem, rewrittenAt: new Date() }).where(eq(jobs.id, j.id));
        return false;
      }
      // Only apply if the source did not change while the model was working.
      await this.db.update(jobs).set({ description: res.output.en.trim(), descriptionAr: res.output.ar.trim() || null, rewriteHash: hash as never, rewrittenAt: new Date(), rewriteError: null })
        .where(and(eq(jobs.id, j.id), sql`${jobs.descriptionSource} = ${j.description_source}`));
      await this.db.update(aiRequests).set({ ...usage, status: 'succeeded' }).where(eq(aiRequests.id, req.id));
      return true;
    } catch (e) {
      const msg = e instanceof AiRefusal ? 'refused' : e instanceof AiInvalidOutput ? `invalid:${e.message}` : (e as Error).message;
      await this.db.update(aiRequests).set({ status: 'failed', error: msg.slice(0, 500), finishedAt: new Date() }).where(eq(aiRequests.id, req.id));
      await this.db.update(jobs).set({ rewriteError: msg.slice(0, 300), rewrittenAt: new Date() }).where(eq(jobs.id, j.id));
      return false;
    }
  }
}
