import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import type { Redis } from 'ioredis';
import { config } from '../config.js';
import { DB, REDIS } from './tokens.js';
import { tooMany } from './errors.js';

/** Fixed-window counters in Redis. Redis enforces limits; Postgres holds durable state (HLD s08). */
@Injectable()
export class RateLimiter {
  private table?: Promise<unknown>;
  constructor(@Inject(REDIS) private redis: Redis, @Inject(DB) private db: Db) {}

  /** RATE_LIMIT_STORE=postgres: the same counters in one table, for hosting without Redis (client demo). */
  private async hitPg(key: string, limit: number, windowSec: number) {
    this.table ??= this.db.execute(sql`CREATE TABLE IF NOT EXISTS rate_limits (key text PRIMARY KEY, n integer NOT NULL, resets_at timestamptz NOT NULL)`)
      .catch((e) => { this.table = undefined; throw e; });
    await this.table;
    const r = await this.db.execute<{ n: number; ttl: number }>(sql`
      INSERT INTO rate_limits AS r (key, n, resets_at) VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
      ON CONFLICT (key) DO UPDATE SET
        n = CASE WHEN r.resets_at <= now() THEN 1 ELSE r.n + 1 END,
        resets_at = CASE WHEN r.resets_at <= now() THEN excluded.resets_at ELSE r.resets_at END
      RETURNING n, ceil(extract(epoch FROM resets_at - now()))::int AS ttl`);
    const { n, ttl } = r.rows[0];
    return n <= limit ? { ok: true, retryAfterSec: 0 } : { ok: false, retryAfterSec: Math.max(ttl, 1) };
  }

  async hit(key: string, limit: number, windowSec: number): Promise<{ ok: boolean; retryAfterSec: number }> {
    if (config().RATE_LIMIT_STORE === 'postgres') return this.hitPg(key, limit, windowSec);
    const k = `rl:${key}`;
    const n = await this.redis.incr(k);
    if (n === 1) await this.redis.expire(k, windowSec);
    if (n <= limit) return { ok: true, retryAfterSec: 0 };
    const ttl = await this.redis.ttl(k);
    return { ok: false, retryAfterSec: Math.max(ttl, 1) };
  }
  async enforce(key: string, limit: number, windowSec: number, code = 'rate_limited') {
    const r = await this.hit(key, limit, windowSec);
    if (!r.ok) throw tooMany(code, r.retryAfterSec);
  }
}
