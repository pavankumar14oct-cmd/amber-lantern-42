// Storage. The proof of concept uses SQLite (built into Node 22) so it runs with zero installs.
// Production uses PostgreSQL with the same tables: see db/schema.postgres.sql.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Job, RunStats } from './types.ts';

export class Store {
  db: DatabaseSync;

  constructor(path = process.env.KC_DB ?? 'data/jobs.db') {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = TRUNCATE; -- works on every disk, including synced and mounted folders
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY, source_id TEXT NOT NULL, source_kind TEXT NOT NULL, external_id TEXT NOT NULL,
        title TEXT NOT NULL, employer TEXT NOT NULL, display_employer TEXT NOT NULL,
        url TEXT NOT NULL, apply_url TEXT NOT NULL, city TEXT, country TEXT, remote INTEGER NOT NULL DEFAULT 0,
        level TEXT NOT NULL, func TEXT NOT NULL, industry TEXT, employment_type TEXT NOT NULL,
        salary_monthly_min INTEGER, salary_monthly_max INTEGER, salary_currency TEXT,
        description TEXT NOT NULL, posted_at TEXT NOT NULL, expires_at TEXT NOT NULL,
        fingerprint TEXT NOT NULL, quality_score INTEGER NOT NULL, quality_flags TEXT NOT NULL,
        status TEXT NOT NULL, duplicate_of TEXT, first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS jobs_fp ON jobs(fingerprint);
      CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status, country, level);
      CREATE INDEX IF NOT EXISTS jobs_source ON jobs(source_id, status);
      CREATE TABLE IF NOT EXISTS runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT NOT NULL, started_at TEXT NOT NULL,
        fetched INTEGER, inserted INTEGER, updated INTEGER, duplicates INTEGER, held INTEGER,
        rejected INTEGER, expired INTEGER, error TEXT, ms INTEGER
      );
    `);
  }

  get(id: string): Job | null {
    const r = this.db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    return r ? rowToJob(r) : null;
  }

  /** Live jobs with the same fingerprint, or from the same employer in the same country (for fuzzy checks). */
  candidates(fp: string, employerKey: string, country: string | null, excludeId: string): Job[] {
    return this.db
      .prepare(
        `SELECT * FROM jobs WHERE id <> ? AND status IN ('live','held')
         AND (fingerprint = ? OR (lower(employer) = ? AND IFNULL(country,'') = IFNULL(?,'')))
         LIMIT 200`,
      )
      .all(excludeId, fp, employerKey, country)
      .map(rowToJob);
  }

  upsert(j: Job): 'inserted' | 'updated' {
    const existed = !!this.db.prepare('SELECT 1 FROM jobs WHERE id = ?').get(j.id);
    this.db
      .prepare(
        `INSERT INTO jobs VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           title=excluded.title, employer=excluded.employer, display_employer=excluded.display_employer,
           url=excluded.url, apply_url=excluded.apply_url, city=excluded.city, country=excluded.country,
           remote=excluded.remote, level=excluded.level, func=excluded.func, industry=excluded.industry,
           employment_type=excluded.employment_type, salary_monthly_min=excluded.salary_monthly_min,
           salary_monthly_max=excluded.salary_monthly_max, salary_currency=excluded.salary_currency,
           description=excluded.description, expires_at=excluded.expires_at, fingerprint=excluded.fingerprint,
           quality_score=excluded.quality_score, quality_flags=excluded.quality_flags, status=excluded.status,
           duplicate_of=excluded.duplicate_of, last_seen_at=excluded.last_seen_at`,
      )
      .run(
        j.id, j.sourceId, j.sourceKind, j.externalId, j.title, j.employer, j.displayEmployer, j.url, j.applyUrl,
        j.city, j.country, j.remote ? 1 : 0, j.level, j.func, j.industry, j.employmentType,
        j.salaryMonthlyMin, j.salaryMonthlyMax, j.salaryCurrency, j.description, j.postedAt, j.expiresAt,
        j.fingerprint, j.quality.score, JSON.stringify(j.quality.flags), j.status, j.duplicateOf ?? null,
        j.firstSeenAt, j.lastSeenAt,
      );
    return existed ? 'updated' : 'inserted';
  }

  setStatus(id: string, status: Job['status'], duplicateOf: string | null = null) {
    this.db.prepare('UPDATE jobs SET status = ?, duplicate_of = ? WHERE id = ?').run(status, duplicateOf, id);
  }

  liveCount(sourceId: string): number {
    return Number((this.db.prepare(`SELECT count(*) n FROM jobs WHERE source_id = ? AND status = 'live'`).get(sourceId) as any).n);
  }

  /** Jobs that disappeared from their source in this run are closed. */
  expireMissing(sourceId: string, seenIds: string[], now: string): number {
    const live = this.db
      .prepare(`SELECT id FROM jobs WHERE source_id = ? AND status IN ('live','held')`)
      .all(sourceId) as { id: string }[];
    const seen = new Set(seenIds);
    let n = 0;
    for (const { id } of live) if (!seen.has(id)) { this.db.prepare(`UPDATE jobs SET status='expired', expires_at=? WHERE id=?`).run(now, id); n++; }
    return n;
  }

  /** Closing dates passed, or nothing heard from the source for too long. */
  expireByDate(now: string, staleDays = 45): number {
    const cutoff = new Date(+new Date(now) - staleDays * 86_400_000).toISOString();
    const r = this.db
      .prepare(`UPDATE jobs SET status='expired' WHERE status IN ('live','held') AND (expires_at < ? OR last_seen_at < ?)`)
      .run(now, cutoff);
    return Number(r.changes);
  }

  live(limit = 10_000): Job[] {
    return this.db.prepare(`SELECT * FROM jobs WHERE status='live' ORDER BY posted_at DESC LIMIT ?`).all(limit).map(rowToJob);
  }

  byStatus(status: Job['status'], limit = 500): Job[] {
    return this.db.prepare(`SELECT * FROM jobs WHERE status=? ORDER BY last_seen_at DESC LIMIT ?`).all(status, limit).map(rowToJob);
  }

  logRun(s: RunStats, startedAt: string) {
    this.db
      .prepare(`INSERT INTO runs (source_id, started_at, fetched, inserted, updated, duplicates, held, rejected, expired, error, ms) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(s.sourceId, startedAt, s.fetched, s.inserted, s.updated, s.duplicates, s.held, s.rejected, s.expired, s.error ?? null, s.ms);
  }

  lastRuns(): any[] {
    return this.db
      .prepare(
        `SELECT r.*, (SELECT count(*) FROM jobs j WHERE j.source_id = r.source_id AND j.status='live') AS live_now,
                (SELECT count(*) FROM runs f WHERE f.source_id = r.source_id AND f.error IS NOT NULL
                   AND f.id > IFNULL((SELECT max(id) FROM runs ok WHERE ok.source_id = r.source_id AND ok.error IS NULL), 0)) AS failures_in_a_row
         FROM runs r WHERE r.id IN (SELECT max(id) FROM runs GROUP BY source_id) ORDER BY r.source_id`,
      )
      .all();
  }

  counts(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const r of this.db.prepare('SELECT status, count(*) n FROM jobs GROUP BY status').all() as any[]) out[r.status] = Number(r.n);
    return out;
  }

  close() { this.db.close(); }
}

function rowToJob(r: any): Job {
  return {
    id: r.id, sourceId: r.source_id, sourceKind: r.source_kind, externalId: r.external_id, title: r.title,
    employer: r.employer, displayEmployer: r.display_employer, url: r.url, applyUrl: r.apply_url,
    city: r.city, country: r.country, remote: !!r.remote, level: r.level, func: r.func, industry: r.industry,
    employmentType: r.employment_type, salaryMonthlyMin: r.salary_monthly_min, salaryMonthlyMax: r.salary_monthly_max,
    salaryCurrency: r.salary_currency, description: r.description, postedAt: r.posted_at, expiresAt: r.expires_at,
    fingerprint: r.fingerprint, quality: { score: r.quality_score, flags: JSON.parse(r.quality_flags) },
    status: r.status, duplicateOf: r.duplicate_of ?? undefined, firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at,
  };
}
