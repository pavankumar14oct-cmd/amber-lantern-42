// Shared types for the Khaleej Careers job ingestion pipeline.

export type SourceKind =
  | 'greenhouse'
  | 'lever'
  | 'smartrecruiters'
  | 'workday'
  | 'workable'
  | 'careerpage'
  | 'govportal';

/** One entry in config/sources.json */
export interface SourceConfig {
  id: string;                 // unique, e.g. "gh-acme"
  kind: SourceKind;
  employer: string;           // display name of the employer / portal
  enabled: boolean;
  /** ATS identifiers */
  board?: string;             // greenhouse board token, lever company slug, smartrecruiters company id, workable account
  region?: 'us' | 'eu';       // greenhouse only: boards on job-boards.eu.greenhouse.io are 'eu'
  workday?: { host: string; tenant: string; site: string };
  /** career page / gov portal */
  url?: string;
  mode?: 'jsonld' | 'rss' | 'selectors';
  render?: boolean;           // use Playwright to render JS before extracting
  selectors?: {
    item: string; title: string; link: string;
    location?: string; date?: string; description?: string;
  };
  /** behaviour */
  confidential?: boolean;     // publish without the employer name
  defaultCountry?: string;    // ISO-2, used when the posting has no country
  maxJobs?: number;
  rateLimitMs?: number;       // min gap between requests to this host
  fixture?: string;           // path to a saved response, used in offline / test mode
  notes?: string;
}

/** What an adapter returns before any cleaning. */
export interface RawJob {
  sourceId: string;
  externalId: string;
  title: string;
  employer: string;
  url: string;
  applyUrl?: string;
  locationText?: string;
  descriptionHtml?: string;
  department?: string;
  employmentType?: string;
  experienceText?: string;
  salaryText?: string;
  salary?: { min?: number; max?: number; currency?: string; period?: string };
  postedAt?: string;          // ISO
  validThrough?: string;      // ISO
  remote?: boolean;
}

export type Level = 'entry' | 'mid' | 'senior' | 'leadership';

export interface Job {
  id: string;                 // stable id = sourceId:externalId
  sourceId: string;
  sourceKind: SourceKind;
  externalId: string;
  title: string;
  employer: string;           // real employer (internal only)
  displayEmployer: string;    // what the site shows ("Confidential employer" if needed)
  url: string;
  applyUrl: string;
  city: string | null;
  country: string | null;     // ISO-2
  remote: boolean;
  level: Level;
  func: string;               // job function
  industry: string | null;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'internship' | 'temporary';
  salaryMonthlyMin: number | null;
  salaryMonthlyMax: number | null;
  salaryCurrency: string | null;
  description: string;        // cleaned plain text, contact details removed
  contacts?: { emails: string[]; phones: string[]; lines: string[] }; // staff-only, from the original text
  postedAt: string;
  expiresAt: string;
  fingerprint: string;        // for duplicate detection
  quality: { score: number; flags: string[] };
  status: 'live' | 'held' | 'rejected' | 'expired' | 'duplicate';
  duplicateOf?: string;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface RunStats {
  sourceId: string;
  fetched: number;
  inserted: number;
  updated: number;
  duplicates: number;
  held: number;
  rejected: number;
  expired: number;
  error?: string;
  ms: number;
}

type MaybeAsync<T> = T | Promise<T>;
/** Storage used by the pipeline. SQLite (Store) for the zero-install demo, PgStore for production. */
export interface JobStore {
  get(id: string): MaybeAsync<Job | null>;
  candidates(fp: string, employerKey: string, country: string | null, excludeId: string): MaybeAsync<Job[]>;
  upsert(j: Job): MaybeAsync<'inserted' | 'updated'>;
  setStatus(id: string, status: Job['status'], duplicateOf?: string | null): MaybeAsync<void>;
  liveCount(sourceId: string): MaybeAsync<number>;
  expireMissing(sourceId: string, seenIds: string[], now: string): MaybeAsync<number>;
  expireByDate(now: string, staleDays?: number): MaybeAsync<number>;
  logRun(s: RunStats, startedAt: string): MaybeAsync<void>;
}
