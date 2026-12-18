import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { z } from 'zod';
import type { Db } from '@kc/db';
import { ClientIp, Public } from '../common/auth.js';
import { OutboxService } from '../common/outbox.service.js';
import { RateLimiter } from '../common/rate-limit.js';
import { DB } from '../common/tokens.js';
import { body } from '../common/zod.js';

const Contact = z.object({
  name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(254), phone: z.string().trim().max(30).optional(),
  topic: z.string().trim().max(60), message: z.string().trim().min(5).max(3000),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
}).strict();

/** Public contact form: becomes a CRM lead (source contact_form). Rate-limited per IP. */
@Controller()
export class ContactController {
  constructor(@Inject(DB) private db: Db, private outbox: OutboxService, private rl: RateLimiter) {}
  @Public() @Post('contact') @HttpCode(202)
  async contact(@Body(body(Contact)) b: z.infer<typeof Contact>, @ClientIp() ip: string | null) {
    await this.rl.enforce(`contact:${ip ?? 'unknown'}`, 5, 3600);
    await this.outbox.add(this.db, 'crm.lead', { email: b.email, phone: b.phone, name: b.name, source: 'contact_form', detail: { topic: b.topic, message: b.message } });
    await this.outbox.kick();
    return { ok: true };
  }
}
