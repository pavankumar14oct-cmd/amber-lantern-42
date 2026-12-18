import { Global, Injectable, Module, type OnModuleInit } from '@nestjs/common';
import { QueueService } from '../common/queue.service.js';
import { makeEmailProvider, type EmailProvider, type OutboundEmail } from './providers.js';
import { render, type Locale } from './templates.js';

export const EMAIL_QUEUE = 'email.send';

@Injectable()
export class EmailService implements OnModuleInit {
  provider: EmailProvider = makeEmailProvider();
  constructor(private queues: QueueService) {}
  onModuleInit() {
    // Bounded exponential retries; a message that keeps failing lands in BullMQ's failed set for alerting.
    this.queues.register(EMAIL_QUEUE, (m: OutboundEmail) => this.provider.send(m), { concurrency: 8, defaults: { attempts: 6, backoff: { type: 'exponential', delay: 10_000 } } });
  }
  /** Queue a templated email. jobId (optional) de-duplicates retries of the same logical message. */
  async sendTemplate(to: string, template: string, locale: Locale, vars: Record<string, string | number>, jobId?: string) {
    const { subject, text } = render(template, locale, vars);
    await this.queues.enqueue(EMAIL_QUEUE, { to, subject, text, tags: { template } }, jobId ? { jobId } : {});
  }
  async sendRaw(m: OutboundEmail, jobId?: string) {
    await this.queues.enqueue(EMAIL_QUEUE, m, jobId ? { jobId } : {});
  }
}

@Global()
@Module({ providers: [EmailService], exports: [EmailService] })
export class EmailModule {}
