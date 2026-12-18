// PostgreSQL store for production (RDS). Same contract as the SQLite Store, against the platform's jobs table.
import type pg from 'pg';
import type { Job, JobStore, RunStats, SourceConfig } from './types.ts';

const COLS = `id, source_id, source_kind, external_id, title, employer, display_employer, url, apply_url, city, country, remote, level, func,
  industry, employment_type, salary_monthly_min, salary_monthly_max, salary_currency, description, posted_at, expires_at, fingerprint,
  quality_score, quality_flags, status, duplicate_of, first_seen_at, last_seen_at`;

export class PgStore implements JobStore {
  constructor(private pool: pg.Pool) {}

  /** Mirror config/sources.json into job_sources. Approval columns are left to the admin UI. */
  async syncSources(sources: SourceConfig[]) {
    for (const s of sources) {
      await this.pool.query(
        `INSERT INTO job_sources (id, kind, employer, config, enabled) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET kind=excluded.kind, employer=excluded.employer, config=excluded.config, enabled=excluded.enabled`,
        [s.id, s.kind, s.employer, JSON.stringify(s), s.enabled],
      );
    }
  }

  /** Only sources that are enabled AND recorded as approved by a person are collected (HLD s06: approved sources only). */
  async approvedSources(): Promise<SourceConfig[]> {
    const r = await this.pool.query(`SELECT config FROM job_sources WHERE enabled AND approved_at IS NOT NULL ORDER BY id`);
    return r.rows.map((x) => x.config as SourceConfig);
  }

  async get(id: string) {
    const r = await this.pool.query(`SELECT ${COLS} FROM jobs WHERE id = $1`, [id]);
    return r.rows[0] ? rowToJob(r.rows[0]) : null;
  }

  async candidates(fp: string, employerKey: string, country: string | null, excludeId: string) {
    const r = await this.pool.query(
      `SELECT ${COLS} FROM jobs WHERE id <> $1 AND status IN ('live','held')
       AND (fingerprint = $2 OR (lower(employer) = $3 AND coalesce(country,'') = coalesce($4,''))) LIMIT 200`,
      [excludeId, fp, employerKey, country],
    );
    return r.rows.map(rowToJob);
  }

  async upsert(j: Job): Promise<'inserted' | 'updated'> {
    const r = await this.pool.query(
      `INSERT INTO jobs (${COLS}, origin, description_source, source_contacts) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,'ingested',$20,$30)
       ON CONFLICT (id) DO UPDATE SET
         title=excluded.title, employer=excluded.employer, display_employer=excluded.display_employer, url=excluded.url, apply_url=excluded.apply_url,
         city=excluded.city, country=excluded.country, remote=excluded.remote, level=excluded.level, func=excluded.func, industry=excluded.industry,
         employment_type=excluded.employment_type, salary_monthly_min=excluded.salary_monthly_min, salary_monthly_max=excluded.salary_monthly_max,
         salary_currency=excluded.salary_currency,
         -- Keep the AI rewrite unless the employer changed the ad; then show the new text until it is rewritten again.
         description = CASE WHEN jobs.description_source IS NOT DISTINCT FROM excluded.description_source THEN jobs.description ELSE excluded.description END,
         description_ar = CASE WHEN jobs.description_source IS NOT DISTINCT FROM excluded.description_source THEN jobs.description_ar ELSE NULL END,
         rewrite_hash = CASE WHEN jobs.description_source IS NOT DISTINCT FROM excluded.description_source THEN jobs.rewrite_hash ELSE NULL END,
         rewrite_error = CASE WHEN jobs.description_source IS NOT DISTINCT FROM excluded.description_source THEN jobs.rewrite_error ELSE NULL END,
         description_source=excluded.description_source, source_contacts=excluded.source_contacts, expires_at=excluded.expires_at, fingerprint=excluded.fingerprint,
         quality_score=excluded.quality_score, quality_flags=excluded.quality_flags, duplicate_of=excluded.duplicate_of, last_seen_at=excluded.last_seen_at,
         -- a person's review decision on a held job sticks until the posting itself changes status
         status = CASE WHEN jobs.reviewed_by IS NOT NULL AND jobs.status IN ('live','rejected') AND excluded.status = 'held' THEN jobs.status ELSE excluded.status END
       RETURNING (xmax = 0) AS inserted`,
      [j.id, j.sourceId, j.sourceKind, j.externalId, j.title, j.employer, j.displayEmployer, j.url, j.applyUrl, j.city, j.country, j.remote, j.level, j.func,
        j.industry, j.employmentType, j.salaryMonthlyMin, j.salaryMonthlyMax, j.salaryCurrency, j.description, j.postedAt, j.expiresAt, j.fingerprint,
        j.quality.score, j.quality.flags, j.status, j.duplicateOf ?? null, j.firstSeenAt, j.lastSeenAt, j.contacts ? JSON.stringify(j.contacts) : null],
    );
    return r.rows[0].inserted ? 'inserted' : 'updated';
  }

  async setStatus(id: string, status: Job['status'], duplicateOf: string | null = null) {
    await this.pool.query(`UPDATE jobs SET status = $2, duplicate_of = $3 WHERE id = $1`, [id, status, duplicateOf]);
  }

  async liveCount(sourceId: string) {
    const r = await this.pool.query(`SELECT count(*)::int n FROM jobs WHERE source_id = $1 AND status = 'live'`, [sourceId]);
    return r.rows[0].n as number;
  }

  async expireMissing(sourceId: string, seenIds: string[], now: string) {
    const r = await this.pool.query(
      `UPDATE jobs SET status='expired', expires_at=$3 WHERE source_id=$1 AND status IN ('live','held') AND NOT (id = ANY($2::text[]))`,
      [sourceId, seenIds, now],
    );
    return r.rowCount ?? 0;
  }

  async expireByDate(now: string, staleDays = 45) {
    const r = await this.pool.query(
      `UPDATE jobs SET status='expired' WHERE origin='ingested' AND status IN ('live','held') AND (expires_at < $1 OR last_seen_at < $1::timestamptz - make_interval(days => $2))`,
      [now, staleDays],
    );
    return r.rowCount ?? 0;
  }

  async logRun(s: RunStats, startedAt: string) {
    await this.pool.query(
      `INSERT INTO ingestion_runs (source_id, started_at, fetched, inserted, updated, duplicates, held, rejected, expired, error, ms) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [s.sourceId, startedAt, s.fetched, s.inserted, s.updated, s.duplicates, s.held, s.rejected, s.expired, s.error ?? null, s.ms],
    );
  }

  async health() {
    const r = await this.pool.query(`
      SELECT r.*, (SELECT count(*)::int FROM jobs j WHERE j.source_id = r.source_id AND j.status='live') AS live_now,
        (SELECT count(*)::int FROM ingestion_runs f WHERE f.source_id = r.source_id AND f.error IS NOT NULL
           AND f.id > coalesce((SELECT max(id) FROM ingestion_runs ok WHERE ok.source_id = r.source_id AND ok.error IS NULL), 0)) AS failures_in_a_row
      FROM ingestion_runs r WHERE r.id IN (SELECT max(id) FROM ingestion_runs GROUP BY source_id) ORDER BY r.source_id`);
    return r.rows;
  }
}

function rowToJob(r: any): Job {
  const iso = (d: Date | string | null) => (d instanceof Date ? d.toISOString() : d) as string;
  return {
    id: r.id, sourceId: r.source_id, sourceKind: r.source_kind, externalId: r.external_id, title: r.title, employer: r.employer,
    displayEmployer: r.display_employer, url: r.url, applyUrl: r.apply_url, city: r.city, country: r.country, remote: r.remote, level: r.level,
    func: r.func, industry: r.industry, employmentType: r.employment_type, salaryMonthlyMin: r.salary_monthly_min, salaryMonthlyMax: r.salary_monthly_max,
    salaryCurrency: r.salary_currency, description: r.description, postedAt: iso(r.posted_at), expiresAt: iso(r.expires_at), fingerprint: r.fingerprint,
    quality: { score: r.quality_score, flags: r.quality_flags ?? [] }, status: r.status, duplicateOf: r.duplicate_of ?? undefined,
    firstSeenAt: iso(r.first_seen_at), lastSeenAt: iso(r.last_seen_at),
  };
}
