import { createHash } from 'node:crypto';
// The pipeline for one source:
// collect -> standardise -> anonymise -> quality check -> de-duplicate -> store -> expire what disappeared.
import { greenhouse, lever, smartrecruiters, workable, workday } from './adapters/ats.ts';
import { careerPage, govPortal } from './adapters/pages.ts';
import { anonymise, assessQuality, extractContacts, fingerprint, normEmployer, normTitle, similarity, SOURCE_RANK } from './clean.ts';
import { htmlToText } from './html.ts';
import {
  cleanTitle, inferEmploymentType, inferFunction, inferLevel, LOCAL_CURRENCY, parseLocation, parseSalaryText, toMonthly,
} from './normalise.ts';
import type { JobStore as Store } from './types.ts';
import type { Job, RawJob, RunStats, SourceConfig, SourceKind } from './types.ts';

const ADAPTERS: Record<SourceKind, (s: SourceConfig) => Promise<RawJob[]>> = {
  greenhouse, lever, smartrecruiters, workday, workable, careerpage: careerPage, govportal: govPortal,
};

const DEFAULT_LIFETIME_DAYS = 45;
const SITE = process.env.KC_SITE_URL ?? 'https://khaleejcareers.com';

export async function collect(src: SourceConfig): Promise<RawJob[]> {
  return ADAPTERS[src.kind](src);
}

export function standardise(raw: RawJob, src: SourceConfig, now = new Date()): Job {
  const nowIso = now.toISOString();
  const descriptionRaw = htmlToText(raw.descriptionHtml);
  const { city, country, foreign } = parseLocation(raw.locationText, src.defaultCountry);
  const remote = !!raw.remote || /\bremote\b/i.test(raw.locationText ?? '');

  let salaryMin: number | null = null, salaryMax: number | null = null, currency: string | null = null;
  if (raw.salary?.min || raw.salary?.max) {
    salaryMin = toMonthly(raw.salary.min ?? raw.salary.max!, raw.salary.period);
    salaryMax = toMonthly(raw.salary.max ?? raw.salary.min!, raw.salary.period);
    currency = raw.salary.currency ?? (country ? LOCAL_CURRENCY[country] : null) ?? null;
  } else {
    const s = parseSalaryText(raw.salaryText ?? descriptionRaw, country ? LOCAL_CURRENCY[country] : undefined);
    if (s) ({ min: salaryMin, max: salaryMax, currency } = s);
  }

  const postedAt = validDate(raw.postedAt) ?? nowIso;
  const expiresAt =
    validDate(raw.validThrough) ?? new Date(+new Date(postedAt) + DEFAULT_LIFETIME_DAYS * 86_400_000).toISOString();
  const description = anonymise(descriptionRaw, { employer: raw.employer, confidential: src.confidential });
  const title = cleanTitle(htmlToText(raw.title));
  // Confidential sources get an opaque id: the source id (e.g. "sr-acme") would otherwise reveal the employer in URLs.
  const id = src.confidential ? `c-${createHash('sha256').update(`${src.id}:${raw.externalId}`).digest('hex').slice(0, 20)}` : `${src.id}:${raw.externalId}`;

  const quality = assessQuality({
    title, descriptionRaw, description, country, remote, postedAt, expiresAt,
    salaryMonthlyMax: salaryMax, salaryCurrency: currency, employer: raw.employer, foreign,
  }, now);
  if (+new Date(expiresAt) < +now && quality.status !== 'rejected') quality.status = 'expired' as any;

  return {
    id,
    sourceId: src.id,
    sourceKind: src.kind,
    externalId: raw.externalId,
    title,
    employer: raw.employer,
    displayEmployer: src.confidential ? 'Confidential employer' : raw.employer,
    url: raw.url,
    // Confidential roles and roles with no apply link go through our own apply page (and into the CRM).
    applyUrl: src.confidential || !raw.applyUrl ? `${SITE}/apply/${encodeURIComponent(id)}` : raw.applyUrl,
    city,
    country,
    remote,
    level: inferLevel(title, raw.experienceText, descriptionRaw),
    func: inferFunction(title, raw.department),
    industry: null,
    employmentType: inferEmploymentType(raw.employmentType, title),
    salaryMonthlyMin: salaryMin,
    salaryMonthlyMax: salaryMax,
    salaryCurrency: currency,
    description,
    contacts: extractContacts(descriptionRaw),
    postedAt,
    expiresAt,
    fingerprint: fingerprint(title, raw.employer, city, country),
    quality: { score: quality.score, flags: quality.flags },
    status: quality.status as Job['status'],
    firstSeenAt: nowIso,
    lastSeenAt: nowIso,
  };
}

/** Finds an existing job that is the same role. Returns the id of the job that should be kept. */
export async function findDuplicate(job: Job, store: Store): Promise<Job | null> {
  const cands = await store.candidates(job.fingerprint, job.employer.toLowerCase(), job.country, job.id);
  for (const c of cands) {
    // Two openings with the same title in one employer's own system are separate vacancies.
    if (c.sourceId === job.sourceId) continue;
    const sameFp = c.fingerprint === job.fingerprint;
    const fuzzy =
      !sameFp &&
      normEmployer(c.employer) === normEmployer(job.employer) &&
      (c.city ?? '') === (job.city ?? '') &&
      wordOverlap(normTitle(c.title), normTitle(job.title)) >= 0.6 &&
      similarity(c.description, job.description) > 0.8;
    if (sameFp || fuzzy) return c;
  }
  return null;
}

export async function runSource(src: SourceConfig, store: Store, now = new Date()): Promise<RunStats> {
  const t0 = Date.now();
  const stats: RunStats = { sourceId: src.id, fetched: 0, inserted: 0, updated: 0, duplicates: 0, held: 0, rejected: 0, expired: 0, ms: 0 };
  const startedAt = now.toISOString();
  const before = await store.liveCount(src.id);
  try {
    const raws = await collect(src);
    stats.fetched = raws.length;
    const seen: string[] = [];
    for (const raw of raws) {
      if (!raw.title || !raw.externalId) continue;
      const job = standardise(raw, src, now);
      const prev = await store.get(job.id);
      if (prev) job.firstSeenAt = prev.firstSeenAt;
      seen.push(job.id);

      if (job.status === 'live' || job.status === 'held') {
        const dup = await findDuplicate(job, store);
        if (dup) {
          // Keep the copy from the better source (employer's own system > career page > portal); else the older one.
          const mineWins = SOURCE_RANK[job.sourceKind] < SOURCE_RANK[dup.sourceKind];
          if (mineWins) await store.setStatus(dup.id, 'duplicate', job.id);
          else { job.status = 'duplicate'; job.duplicateOf = dup.id; }
          stats.duplicates++;
        }
      }
      if (job.status === 'held') stats.held++;
      if (job.status === 'rejected') stats.rejected++;
      stats[await store.upsert(job)]++;
    }
    // Safety: if a source suddenly returns far fewer jobs (site changed, blocked), don't wipe its listings.
    if (raws.length === 0 && before > 0) throw new Error(`returned 0 jobs but ${before} are live: check the source before expiring`);
    if (before > 10 && raws.length < before * 0.3) {
      stats.error = `returned ${raws.length} jobs vs ${before} live: skipped expiry, check the source`;
    } else {
      stats.expired = await store.expireMissing(src.id, seen, startedAt);
    }
  } catch (e) {
    stats.error = e instanceof Error ? e.message : String(e);
  }
  stats.ms = Date.now() - t0;
  await store.logRun(stats, startedAt);
  return stats;
}

function wordOverlap(a: string, b: string): number {
  const A = new Set(a.split(' ')), B = new Set(b.split(' '));
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.max(A.size, B.size);
}

function validDate(s?: string): string | undefined {
  if (!s) return undefined;
  const d = new Date(s);
  return isNaN(+d) ? undefined : d.toISOString();
}
