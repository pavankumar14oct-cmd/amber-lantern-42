import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import { jobSources, type Db } from '@kc/db';
import { INTERVALS, PgStore, runSource, type SourceConfig } from '@kc/pipeline';
import type pg from 'pg';
import { AuditService } from '../common/audit.service.js';
import { AppError, notFound } from '../common/errors.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';
import { RewriteService } from './rewrite.service.js';

const DEFAULT_SOURCES = fileURLToPath(new URL('../../../../packages/pipeline/config/sources.json', import.meta.url));

/**
 * Job ingestion on Postgres + BullMQ (HLD s06 ingestion flow). Collects only sources that are enabled
 * in config AND approved by a person in the admin UI. One repeatable job per source; politeness lives in the pipeline.
 */
@Injectable()
export class IngestionService implements OnModuleInit {
  private log = new Logger('Ingestion');
  private store: PgStore;
  constructor(@Inject(DB) private db: Db, @Inject('PG') pgc: { pool: pg.Pool }, private queues: QueueService, private audit: AuditService, private rewrite: RewriteService) {
    this.store = new PgStore(pgc.pool);
  }

  onModuleInit() {
    this.queues.register('ingest.source', (d: { id: string }) => this.runOne(d.id), { concurrency: 4, defaults: { attempts: 3, backoff: { type: 'exponential', delay: 60_000 } } });
    this.queues.register('ingest.sweep', () => this.sweep(), { concurrency: 1 });
  }

  loadConfig(path = process.env.KC_SOURCES ?? DEFAULT_SOURCES): SourceConfig[] {
    const base = dirname(resolve(path));
    const list = JSON.parse(readFileSync(path, 'utf8')).sources as SourceConfig[];
    return list.map((s) => (s.fixture && !isAbsolute(s.fixture) ? { ...s, fixture: resolve(base, '..', s.fixture) } : s));
  }

  /** Called by the worker on boot: mirror config into job_sources and (re)schedule approved sources. */
  async bootstrap() {
    await this.store.syncSources(this.loadConfig());
    const approved = await this.store.approvedSources();
    for (const s of approved) await this.queues.schedule('ingest.source', `src:${s.id}`, INTERVALS[s.kind] * 60_000, { id: s.id });
    await this.queues.schedule('ingest.sweep', 'sweep', 6 * 3600_000);
    this.log.log(`scheduled ${approved.length} approved sources`);
  }

  async runOne(id: string) {
    const [row] = await this.db.select().from(jobSources).where(eq(jobSources.id, id));
    if (!row) throw notFound('source_not_found');
    if (!row.enabled || !row.approvedAt) throw new AppError('source_not_approved');
    const stats = await runSource(row.config as SourceConfig, this.store);
    if (stats.error && stats.fetched === 0) throw new Error(stats.error); // let BullMQ retry
    await this.rewrite.kick(); // cheap when nothing changed: the sweep only picks jobs whose text differs from the last rewrite
    return stats;
  }

  async sweep() { return { expired: await this.store.expireByDate(new Date().toISOString()) }; }

  async sources() {
    const health = await this.store.health();
    const byId = new Map(health.map((h) => [h.source_id, h]));
    const rows = await this.db.select().from(jobSources).orderBy(jobSources.id);
    return rows.map((r) => {
      const h = byId.get(r.id);
      return { id: r.id, kind: r.kind, employer: r.employer, enabled: r.enabled, approvedBy: r.approvedBy, approvedAt: r.approvedAt,
        lastRun: h ? { at: h.started_at, fetched: h.fetched, inserted: h.inserted, held: h.held, rejected: h.rejected, error: h.error, liveNow: h.live_now, failuresInARow: h.failures_in_a_row } : null };
    });
  }

  async approve(actor: { id: string; email: string }, id: string, approved: boolean) {
    const [r] = await this.db.update(jobSources).set(approved ? { approvedBy: actor.email, approvedAt: new Date() } : { approvedBy: null, approvedAt: null })
      .where(eq(jobSources.id, id)).returning();
    if (!r) throw notFound('source_not_found');
    await this.audit.log({ actorId: actor.id, action: approved ? 'source.approve' : 'source.revoke', entity: 'job_source', entityId: id });
    if (approved && r.enabled) await this.queues.schedule('ingest.source', `src:${id}`, INTERVALS[r.kind as keyof typeof INTERVALS] * 60_000, { id });
    return r;
  }

  async runNow(id: string) {
    await this.queues.enqueue('ingest.source', { id }, { jobId: `manual-${id}-${Math.floor(Date.now() / 60_000)}` });
    return { queued: true };
  }

  async stats() {
    const r = await this.db.execute(sql`select status, count(*)::int n from jobs where origin='ingested' group by status`);
    return Object.fromEntries(r.rows.map((x) => [x.status, x.n]));
  }
}
