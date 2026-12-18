import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, isNull, ne, notExists, or, sql } from 'drizzle-orm';
import { applications, jobSwipes, jobs, resumes, seekerProfiles, type Db } from '@kc/db';
import { AppError, notFound } from '../common/errors.js';
import { DB } from '../common/tokens.js';
import { ApplicationsService } from './applications.service.js';
import { JobsService, PUBLIC, type JobQuery } from './jobs.service.js';

type Kind = 'func' | 'level' | 'country' | 'city' | 'industry' | 'type' | 'remote';
type Card = Awaited<ReturnType<DiscoverService['candidates']>>[number];
export interface Reason { kind: Kind; value: string; from: 'profile' | 'swipes' }

const LIKE = 1, PASS = -0.6, HALF_LIFE_DAYS = 30;
/** Note on applications sent by "Apply to all". Those are not a choice about each role, so they do not train the deck. */
export const AUTO_NOTE = 'Applied from Discover (Apply to all)';
/** Swipes can move the raw score by at most this much either way, so the profile always leads. */
const TASTE_CAP = 1.2;
/** A role outside the seeker's function, or at another level, can never look like a top match. */
const CAP_OTHER_FUNC = 74, CAP_NEXT_LEVEL = 86, CAP_FAR_LEVEL = 74;
const LEVELS = ['entry', 'mid', 'senior', 'leadership'];
/** How much each kind of feature counts when it was learned from swipes. Function and level say most about fit. */
const KIND_WEIGHT: Record<Kind, number> = { func: 1.6, level: 1.2, country: 1, city: 0.8, industry: 0.8, type: 0.5, remote: 0.5 };

function features(j: { func: string; level: string; country: string | null; city: string | null; industry: string | null; employmentType: string; remote: boolean }) {
  const f: [Kind, string][] = [['func', j.func], ['level', j.level], ['type', j.employmentType]];
  if (j.country) f.push(['country', j.country]);
  if (j.city) f.push(['city', j.city]);
  if (j.industry) f.push(['industry', j.industry]);
  if (j.remote) f.push(['remote', 'yes']);
  return f;
}
const key = (k: Kind, v: string) => `${k}:${v.toLowerCase()}`;

/**
 * The swipe deck and "recommended for you". A small, explainable model: the seeker's profile gives a prior,
 * and each swipe nudges the weight of the job's features (function, level, place, industry, type), decaying over time.
 * No AI call, so it is free and instant; every recommendation carries the reasons it was picked.
 */
@Injectable()
export class DiscoverService {
  constructor(@Inject(DB) private db: Db, private apps: ApplicationsService, private jobsSvc: JobsService) {}

  /**
   * Live jobs the seeker has neither swiped nor applied to, newest first. The job areas and countries they chose are
   * a promise, not a hint: roles outside them are left out, never just ranked lower. Nothing chosen means everything.
   */
  private candidates(userId: string, p: Awaited<ReturnType<DiscoverService['profile']>>, limit = 400) {
    return this.db.select({ ...PUBLIC, description: jobs.description, descriptionAr: jobs.descriptionAr })
      .from(jobs)
      .where(and(this.jobsSvc.liveFilter(),
        p?.funcs.length ? inArray(sql`lower(${jobs.func})`, p.funcs.map((x) => x.toLowerCase())) : undefined,
        p?.targetCountries.length ? inArray(jobs.country, p.targetCountries) : undefined,
        notExists(this.db.select({ x: sql`1` }).from(jobSwipes).where(and(eq(jobSwipes.userId, userId), eq(jobSwipes.jobId, jobs.id)))),
        notExists(this.db.select({ x: sql`1` }).from(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobs.id))))))
      .orderBy(desc(jobs.postedAt)).limit(limit);
  }

  /** Learned weight per feature from the seeker's swipes, shrunk towards 0 when there are few examples. */
  async learned(userId: string) {
    const rows = await this.db.select({ action: jobSwipes.action, at: jobSwipes.createdAt, func: jobs.func, level: jobs.level, country: jobs.country, city: jobs.city, industry: jobs.industry, employmentType: jobs.employmentType, remote: jobs.remote })
      .from(jobSwipes).innerJoin(jobs, eq(jobs.id, jobSwipes.jobId)).leftJoin(applications, eq(applications.id, jobSwipes.applicationId))
      .where(and(eq(jobSwipes.userId, userId), or(isNull(applications.note), ne(applications.note, AUTO_NOTE)))).orderBy(desc(jobSwipes.createdAt)).limit(1000);
    const sum = new Map<string, { kind: Kind; value: string; s: number; n: number; likes: number; passes: number }>();
    for (const r of rows) {
      const age = (Date.now() - r.at.getTime()) / 86_400_000;
      const w = (r.action === 'like' ? LIKE : PASS) * Math.pow(0.5, age / HALF_LIFE_DAYS);
      for (const [k, v] of features(r)) {
        const e = sum.get(key(k, v)) ?? { kind: k, value: v, s: 0, n: 0, likes: 0, passes: 0 };
        e.s += w; e.n += 1; r.action === 'like' ? e.likes++ : e.passes++;
        sum.set(key(k, v), e);
      }
    }
    const weights = new Map<string, number>();
    for (const [k, e] of sum) weights.set(k, e.s / (e.n + 2));
    return { weights, stats: [...sum.values()], swipes: rows.length, likes: rows.filter((r) => r.action === 'like').length };
  }

  private async profile(userId: string) {
    const [p] = await this.db.select().from(seekerProfiles).where(eq(seekerProfiles.userId, userId));
    return p;
  }

  private score(j: Card, p: Awaited<ReturnType<DiscoverService['profile']>>, weights: Map<string, number>) {
    const parts: { r: Reason; v: number }[] = [];
    const inArea = !!p?.funcs.some((x) => x.toLowerCase() === j.func.toLowerCase());
    if (inArea) parts.push({ r: { kind: 'func', value: j.func, from: 'profile' }, v: 1.5 });
    if (p?.level && p.level === j.level) parts.push({ r: { kind: 'level', value: j.level, from: 'profile' }, v: 1 });
    if (j.country && p?.targetCountries?.includes(j.country)) parts.push({ r: { kind: 'country', value: j.country, from: 'profile' }, v: 1 });
    if (j.city && p?.currentCity && p.currentCity.toLowerCase() === j.city.toLowerCase()) parts.push({ r: { kind: 'city', value: j.city, from: 'profile' }, v: 0.5 });
    const learnt: { r: Reason; v: number }[] = [];
    for (const [k, v] of features(j)) {
      const w = weights.get(key(k, v));
      if (w) learnt.push({ r: { kind: k, value: v, from: 'swipes' }, v: w * KIND_WEIGHT[k] * 2 });
    }
    const raw = learnt.reduce((a, b) => a + b.v, 0), f = Math.abs(raw) > TASTE_CAP ? TASTE_CAP / Math.abs(raw) : 1;
    for (const x of learnt) parts.push({ r: x.r, v: x.v * f });
    const ageDays = (Date.now() - new Date(j.postedAt).getTime()) / 86_400_000;
    const fresh = 0.6 * Math.exp(-ageDays / 14);
    const pay = j.salaryMonthlyMin ? 0.2 : 0;
    const total = parts.reduce((a, b) => a + b.v, 0) + fresh + pay;
    // Reasons: the strongest positive signals, one per kind, profile matches first on ties.
    const seen = new Set<Kind>();
    const reasons = parts.filter((x) => x.v > 0.15).sort((a, b) => b.v - a.v).filter((x) => !seen.has(x.r.kind) && seen.add(x.r.kind)).slice(0, 3).map((x) => x.r);
    let cap = 98;
    if (p?.funcs.length && !inArea) cap = Math.min(cap, CAP_OTHER_FUNC);
    if (p?.level && p.level !== j.level) cap = Math.min(cap, Math.abs(LEVELS.indexOf(p.level) - LEVELS.indexOf(j.level)) === 1 ? CAP_NEXT_LEVEL : CAP_FAR_LEVEL);
    return { total, reasons, pct: Math.min(cap, matchPct(total)) };
  }

  /** Ranked jobs with reasons. `explore` mixes in a few lower-ranked jobs so the deck keeps learning. */
  async rank(userId: string, limit: number, explore = false, min = 0) {
    const p = await this.profile(userId);
    const [cands, { weights }] = await Promise.all([this.candidates(userId, p), this.learned(userId)]);
    const all = cands.map((j) => ({ j, ...this.score(j, p, weights) })).sort((a, b) => b.pct - a.pct || b.total - a.total);
    // A minimum match (the Discover slider) keeps only roles at or above it, and turns exploring off.
    const scored = min > 0 ? all.filter((x) => x.pct >= min) : all;
    if (min > 0) explore = false;
    let pick = scored.slice(0, limit);
    if (explore && scored.length > limit + 3) {
      // Every 5th card comes from further down, so a seeker is not stuck in one bubble.
      const rest = scored.slice(limit);
      pick = pick.map((x, i) => (i % 5 === 4 ? rest.splice(Math.floor(rest.length / 3), 1)[0] ?? x : x));
    }
    return { jobs: pick.map(({ j, pct, reasons }) => ({ ...j, description: excerpt(j.description), descriptionAr: j.descriptionAr ? excerpt(j.descriptionAr) : null, match: pct, reasons })), remaining: Math.max(0, scored.length - pick.length), scores: all.map((x) => x.pct) };
  }

  /**
   * Live roles scored against the seeker's profile and swipes, for the "minimum match" slider on Find Jobs.
   * Unlike the deck it keeps roles already swiped or applied to. `scores` holds every role's match so the slider can show live counts.
   */
  async matches(userId: string, q: Omit<JobQuery, 'q' | 'page' | 'pageSize' | 'sort'>, min: number, page: number, pageSize: number) {
    const [cands, p, { weights }] = await Promise.all([
      this.db.select(PUBLIC).from(jobs).where(and(this.jobsSvc.liveFilter(), ...this.jobsSvc.filters(q))).orderBy(desc(jobs.postedAt)).limit(400),
      this.profile(userId), this.learned(userId),
    ]);
    const scored = cands.map((j) => { const s = this.score(j as Card, p, weights); return { ...j, match: s.pct, reasons: s.reasons }; })
      .sort((a, b) => b.match - a.match || +new Date(b.postedAt) - +new Date(a.postedAt));
    const hit = scored.filter((j) => j.match >= min);
    return { items: hit.slice((page - 1) * pageSize, page * pageSize), total: hit.length, page, pageSize, scores: scored.map((j) => j.match), byId: Object.fromEntries(scored.map((j) => [j.id, j.match])) };
  }

  async deck(userId: string, limit: number, min = 0) {
    const [r, cv] = await Promise.all([this.rank(userId, limit, true, min), this.hasCv(userId)]);
    return { ...r, hasCv: cv };
  }

  private async hasCv(userId: string) {
    const [p] = await this.db.select({ d: seekerProfiles.defaultResumeId }).from(seekerProfiles).where(eq(seekerProfiles.userId, userId));
    if (p?.d) return true;
    const [r] = await this.db.select({ id: resumes.id }).from(resumes).where(and(eq(resumes.userId, userId), sql`${resumes.deletedAt} IS NULL`)).limit(1);
    return !!r;
  }

  /**
   * Records a swipe. A right swipe ("like") applies with the seeker's CV through Khaleej: instantly for jobs
   * posted with us, and into the staff queue for scraped jobs (the team applies on the seeker's behalf).
   */
  async swipe(userId: string, jobId: string, action: 'pass' | 'like', resumeId?: string, note = 'Applied from Discover (swipe)') {
    const [job] = await this.db.select({ id: jobs.id }).from(jobs).where(and(eq(jobs.id, jobId), this.jobsSvc.liveFilter()));
    if (!job) throw notFound('job_not_found');
    let applicationId: string | null = null;
    if (action === 'like') {
      if (!resumeId && !(await this.hasCv(userId))) throw new AppError('resume_required', 409);
      const [existing] = await this.db.select({ id: applications.id }).from(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));
      applicationId = existing?.id ?? (await this.apps.apply({ userId, jobId, resumeId, via: 'swipe', note })).id;
    }
    await this.db.insert(jobSwipes).values({ userId, jobId, action, applicationId })
      .onConflictDoUpdate({ target: [jobSwipes.userId, jobSwipes.jobId], set: { action, applicationId, createdAt: new Date() } });
    return { jobId, action, applicationId };
  }

  /**
   * Apply to all: applies with the seeker's CV to the roles in their queue (at or above `min` if given; best first, at most `cap`),
   * exactly as a right swipe would. Needs a CV.
   */
  async autoApply(userId: string, min: number, cap = 25) {
    if (!(await this.hasCv(userId))) throw new AppError('resume_required', 409);
    const { jobs: picks } = await this.rank(userId, cap, false, min);
    const applied: string[] = [];
    for (const j of picks) { await this.swipe(userId, j.id, 'like', undefined, AUTO_NOTE); applied.push(j.id); }
    return { applied, count: applied.length };
  }

  /** Undo a pass (a right swipe has already applied; withdraw it from My applications instead). */
  async undo(userId: string, jobId: string) {
    const r = await this.db.delete(jobSwipes).where(and(eq(jobSwipes.userId, userId), eq(jobSwipes.jobId, jobId), eq(jobSwipes.action, 'pass'))).returning({ jobId: jobSwipes.jobId });
    if (!r.length) throw notFound('swipe_not_found');
    return { ok: true };
  }

  /** What the deck has learned, for the "Your preferences" panel. */
  async taste(userId: string) {
    const { stats, swipes, likes } = await this.learned(userId);
    const rank = (sign: 1 | -1) => stats.filter((s) => s.n >= 2 && Math.sign(s.s) === sign && s.kind !== 'type')
      .sort((a, b) => sign * (b.s / (b.n + 2)) - sign * (a.s / (a.n + 2))).slice(0, 6).map((s) => ({ kind: s.kind, value: s.value, likes: s.likes, passes: s.passes }));
    return { swipes, likes, passes: swipes - likes, likesMost: rank(1), passesMost: rank(-1) };
  }

  /** Forget the learned preferences. Applications made by swiping stay. */
  async reset(userId: string) {
    await this.db.delete(jobSwipes).where(eq(jobSwipes.userId, userId));
    return { ok: true };
  }
}

const excerpt = (s: string) => { const t = s.replace(/\s+\n/g, '\n').trim(); return t.length > 600 ? `${t.slice(0, 600).replace(/\s\S*$/, '')}…` : t; };
/** Maps the raw score to a friendly 55–98% "match". Only for display; ordering uses the raw score. */
const matchPct = (x: number) => Math.round(55 + 43 * (1 - Math.exp(-Math.max(0, x) / 3)));
