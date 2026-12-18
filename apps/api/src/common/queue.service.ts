import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker, type JobsOptions } from 'bullmq';
import type { Redis } from 'ioredis';
import { config } from '../config.js';
import { REDIS } from './tokens.js';

export type Handler = (data: any) => Promise<unknown>;
export interface QueueDef { concurrency?: number; limiter?: { max: number; duration: number }; defaults?: JobsOptions }

/**
 * BullMQ wrapper (HLD s02: scheduled matching, AI, email, ingestion, retries).
 * Modules register handlers at startup; the API only enqueues, the worker process consumes.
 * QUEUES_INLINE=1 runs handlers in-process (tests and Redis-less local runs).
 */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private log = new Logger('Queue');
  private handlers = new Map<string, { fn: Handler; def: QueueDef }>();
  private queues = new Map<string, Queue>();
  private workers: Worker[] = [];
  constructor(@Inject(REDIS) private redis: Redis) {}

  register(name: string, fn: Handler, def: QueueDef = {}) { this.handlers.set(name, { fn, def }); }
  get names() { return [...this.handlers.keys()]; }

  private queue(name: string) {
    let q = this.queues.get(name);
    if (!q) {
      const d = this.handlers.get(name)?.def.defaults;
      q = new Queue(name, { connection: this.redis, defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 30_000 }, removeOnComplete: 1000, removeOnFail: 5000, ...d } });
      this.queues.set(name, q);
    }
    return q;
  }

  async enqueue(name: string, data: unknown, opts: JobsOptions = {}) {
    if (config().QUEUES_INLINE === '1') {
      const h = this.handlers.get(name);
      if (!h) throw new Error(`no handler for queue ${name}`);
      return h.fn(data);
    }
    // jobId makes enqueue idempotent: a retried request cannot create a second job.
    return this.queue(name).add(name, data, opts);
  }

  async schedule(name: string, schedulerId: string, everyMs: number, data: unknown = {}) {
    if (config().QUEUES_INLINE === '1') return;
    await this.queue(name).upsertJobScheduler(schedulerId, { every: everyMs }, { name, data });
  }

  startWorkers(only?: string[]) {
    for (const [name, { fn, def }] of this.handlers) {
      if (only && !only.includes(name)) continue;
      const w = new Worker(name, async (job) => fn(job.data), { connection: this.redis.duplicate(), concurrency: def.concurrency ?? 4, limiter: def.limiter });
      w.on('failed', (job, err) => this.log.warn(`${name} job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`));
      this.workers.push(w);
    }
    this.log.log(`workers started: ${this.workers.length}`);
  }

  async onModuleDestroy() {
    await Promise.all(this.workers.map((w) => w.close()));
    await Promise.all([...this.queues.values()].map((q) => q.close()));
  }
}
