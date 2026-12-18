import { Inject, Injectable, Logger } from '@nestjs/common';
import { outboxEvents, type Db } from '@kc/db';
import { eq, sql } from 'drizzle-orm';
import { config } from '../config.js';
import { DB } from './tokens.js';
import { QueueService } from './queue.service.js';

type Tx = Pick<Db, 'insert'>;

/**
 * Transactional outbox (HLD s07): business change and its follow-up task commit together.
 * Topics map 1:1 to queue names. The worker drains every second; in inline mode drain() runs after each request.
 */
@Injectable()
export class OutboxService {
  private log = new Logger('Outbox');
  constructor(@Inject(DB) private db: Db, private queues: QueueService) {}

  async add(tx: Tx, topic: string, payload: Record<string, unknown>) {
    await tx.insert(outboxEvents).values({ topic, payload });
  }

  /** Call after the transaction commits. */
  kick() {
    if (config().QUEUES_INLINE === '1') return this.drain();
  }

  async drain(limit = 50): Promise<number> {
    let done = 0;
    for (;;) {
      const batch = await this.db.transaction(async (tx) => {
        const rows = await tx.execute<{ id: number; topic: string; payload: Record<string, unknown>; attempts: number }>(sql`
          SELECT id, topic, payload, attempts FROM outbox_events
          WHERE processed_at IS NULL AND available_at <= now()
          ORDER BY id LIMIT ${limit} FOR UPDATE SKIP LOCKED`);
        for (const r of rows.rows) {
          try {
            await this.queues.enqueue(r.topic, r.payload, { jobId: `outbox-${r.id}` });
            await tx.update(outboxEvents).set({ processedAt: new Date() }).where(eq(outboxEvents.id, r.id));
          } catch (e) {
            const err = (e as Error).message;
            this.log.warn(`outbox ${r.id} ${r.topic}: ${err}`);
            const delay = Math.min(2 ** r.attempts * 30, 3600);
            await tx.update(outboxEvents).set({ attempts: r.attempts + 1, lastError: err, availableAt: sql`now() + make_interval(secs => ${delay})` }).where(eq(outboxEvents.id, r.id));
          }
        }
        return rows.rows.length;
      });
      done += batch;
      if (batch < limit) return done;
    }
  }
}
