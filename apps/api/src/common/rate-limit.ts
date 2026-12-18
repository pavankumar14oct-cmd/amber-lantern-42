import { Inject, Injectable } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { REDIS } from './tokens.js';
import { tooMany } from './errors.js';

/** Fixed-window counters in Redis. Redis enforces limits; Postgres holds durable state (HLD s08). */
@Injectable()
export class RateLimiter {
  constructor(@Inject(REDIS) private redis: Redis) {}
  async hit(key: string, limit: number, windowSec: number): Promise<{ ok: boolean; retryAfterSec: number }> {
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
