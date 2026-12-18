import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { eq, or, sql } from 'drizzle-orm';
import { leadActivities, leads, type Db } from '@kc/db';
import { normEmail, normPhone } from '../common/crypto.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';

export interface LeadEvent { userId?: string; email?: string; phone?: string; name?: string; source: string; detail?: Record<string, unknown> }

/**
 * HLD s06 lead capture: registration, application and purchase events create or update a CRM record,
 * de-duplicated by normalised email and phone. Fed by the outbox, so it never blocks the user request.
 */
@Injectable()
export class LeadCaptureService implements OnModuleInit {
  constructor(@Inject(DB) private db: Db, private queues: QueueService) {}
  onModuleInit() { this.queues.register('crm.lead', (e: LeadEvent) => this.capture(e)); }

  async capture(e: LeadEvent): Promise<string> {
    const email = e.email ? normEmail(e.email) : null;
    const phone = normPhone(e.phone);
    if (!email && !phone && !e.userId) throw new Error('lead event without identifier');
    return this.db.transaction(async (tx) => {
      const conds = [email && eq(leads.emailNorm, email), phone && eq(leads.phoneNorm, phone), e.userId && eq(leads.userId, e.userId)].filter(Boolean) as ReturnType<typeof eq>[];
      const [found] = await tx.select().from(leads).where(or(...conds)).limit(1).for('update');
      let leadId: string;
      if (found) {
        leadId = found.id;
        await tx.update(leads).set({
          userId: found.userId ?? e.userId ?? null, emailNorm: found.emailNorm ?? email, phoneNorm: found.phoneNorm ?? phone,
          name: found.name ?? e.name ?? null, updatedAt: new Date(),
          status: e.source === 'purchase' ? 'customer' : found.status,
        }).where(eq(leads.id, found.id));
      } else {
        const [l] = await tx.insert(leads).values({ userId: e.userId ?? null, emailNorm: email, phoneNorm: phone, name: e.name ?? null, source: e.source, status: e.source === 'purchase' ? 'customer' : 'new' })
          .onConflictDoUpdate({ target: leads.emailNorm, set: { updatedAt: sql`now()` } }).returning({ id: leads.id });
        leadId = l.id;
      }
      await tx.insert(leadActivities).values({ leadId, kind: e.source, body: e.detail ?? {} });
      return leadId;
    });
  }
}
