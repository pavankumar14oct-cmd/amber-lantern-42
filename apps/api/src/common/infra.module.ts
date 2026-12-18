import { Global, Module, type OnApplicationShutdown, Inject } from '@nestjs/common';
import { createDb, type Db } from '@kc/db';
import { Redis } from 'ioredis';
import { config } from '../config.js';
import { DB, REDIS } from './tokens.js';
import { AuditService } from './audit.service.js';
import { RateLimiter } from './rate-limit.js';
import { QueueService } from './queue.service.js';
import { OutboxService } from './outbox.service.js';

@Global()
@Module({
  providers: [
    { provide: 'PG', useFactory: () => createDb(config().DATABASE_URL) },
    { provide: DB, useFactory: (pg: { db: Db }) => pg.db, inject: ['PG'] },
    { provide: REDIS, useFactory: () => new Redis(config().REDIS_URL, { maxRetriesPerRequest: null, lazyConnect: config().RATE_LIMIT_STORE === 'postgres' && config().QUEUES_INLINE === '1' }) },
    AuditService, RateLimiter, QueueService, OutboxService,
  ],
  exports: [DB, REDIS, AuditService, RateLimiter, QueueService, OutboxService, 'PG'],
})
export class InfraModule implements OnApplicationShutdown {
  constructor(@Inject('PG') private pg: { pool: { end(): Promise<void> } }, @Inject(REDIS) private redis: Redis) {}
  async onApplicationShutdown() {
    await this.pg.pool.end().catch(() => {});
    this.redis.disconnect();
  }
}
