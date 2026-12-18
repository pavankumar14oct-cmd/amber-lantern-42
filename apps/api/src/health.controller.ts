import { Controller, Get, Inject } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import { Public } from './common/auth.js';
import { DB } from './common/tokens.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(DB) private db: Db) {}
  @Public() @Get()
  async health() {
    await this.db.execute(sql`select 1`);
    return { ok: true };
  }
}
