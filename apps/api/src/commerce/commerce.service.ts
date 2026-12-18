import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { and, desc, eq, inArray, lt, sql } from 'drizzle-orm';
import { cartItems, carts, discountCodes, entitlements, invoices, orderItems, orders, payments, servicePlans, seekerProfiles, users, webhookEvents, type Db } from '@kc/db';
import { config } from '../config.js';
import { AuditService } from '../common/audit.service.js';
import { AppError, conflict, notFound } from '../common/errors.js';
import { OutboxService } from '../common/outbox.service.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';
import { EmailService } from '../email/email.service.js';
import type { Locale } from '../email/templates.js';
import { makeInvoiceProvider, makePaymentProvider, type PaymentEvent, type PayStatus } from './providers.js';

type Grant = { kind: typeof entitlements.$inferInsert['kind']; quota?: number | null; days?: number | null };
const NEXT_ACTION: Record<string, string> = {
  resume_writing: 'Upload your current CV in your dashboard. Your writer will contact you within 1 working day to book the strategy call.',
  linkedin_optimization: 'Share your LinkedIn profile link in your dashboard. We start the audit within 1 working day.',
  interview_prep: 'Tell us the role and interview date in your dashboard so we can schedule your first session.',
  career_navigator: 'Set up your job agent (up to 8 roles) and confirm agency consent in your dashboard.',
  leadership_aid: 'Your advisor will email you within 1 working day to book the confidential discovery session.',
  ai_cv_tailoring: 'Open AI CV tools in your dashboard and tailor your CV to any job.',
};
const money = (minor: number, cur: string) => `${cur} ${(minor / 100).toLocaleString('en', { minimumFractionDigits: 2 })}`;

@Injectable()
export class CommerceService implements OnModuleInit {
  private log = new Logger('Commerce');
  payments = makePaymentProvider();
  invoicesProvider = makeInvoiceProvider();
  constructor(@Inject(DB) private db: Db, private outbox: OutboxService, private queues: QueueService, private email: EmailService, private audit: AuditService) {}

  onModuleInit() {
    this.queues.register('order.paid', (d: { orderId: string }) => this.afterPaid(d.orderId));
    this.queues.register('invoice.create', (d: { orderId: string }) => this.createInvoice(d.orderId), { defaults: { attempts: 8, backoff: { type: 'exponential', delay: 60_000 } } });
    this.queues.register('payments.reconcile', () => this.reconcile(), { concurrency: 1 });
    this.queues.schedule('payments.reconcile', 'reconcile', 10 * 60_000).catch(() => {});
  }

  plans() {
    return this.db.select().from(servicePlans).where(eq(servicePlans.active, true)).orderBy(servicePlans.sort);
  }

  // ----- cart -----
  private async openCart(userId: string) {
    const [c] = await this.db.select().from(carts).where(and(eq(carts.userId, userId), eq(carts.status, 'open')));
    if (c) return c;
    const [n] = await this.db.insert(carts).values({ userId }).onConflictDoNothing().returning();
    return n ?? (await this.db.select().from(carts).where(and(eq(carts.userId, userId), eq(carts.status, 'open'))))[0];
  }

  async cart(userId: string, discountCode?: string) {
    const c = await this.openCart(userId);
    const items = await this.db.select({ planCode: cartItems.planCode, quantity: cartItems.quantity, nameEn: servicePlans.nameEn, nameAr: servicePlans.nameAr, priceMinor: servicePlans.priceMinor, currency: servicePlans.currency, active: servicePlans.active })
      .from(cartItems).innerJoin(servicePlans, eq(servicePlans.code, cartItems.planCode)).where(eq(cartItems.cartId, c.id));
    return { id: c.id, items, ...(await this.price(items.filter((i) => i.active), discountCode)) };
  }

  async setItem(userId: string, planCode: string, quantity: number) {
    const [p] = await this.db.select().from(servicePlans).where(and(eq(servicePlans.code, planCode), eq(servicePlans.active, true)));
    if (!p) throw notFound('plan_not_found');
    const c = await this.openCart(userId);
    if (quantity === 0) await this.db.delete(cartItems).where(and(eq(cartItems.cartId, c.id), eq(cartItems.planCode, planCode)));
    else await this.db.insert(cartItems).values({ cartId: c.id, planCode, quantity }).onConflictDoUpdate({ target: [cartItems.cartId, cartItems.planCode], set: { quantity } });
    await this.db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, c.id));
    return this.cart(userId);
  }

  /** Server-side price and discount validation (HLD s07). The client never sends prices. */
  private async price(items: { priceMinor: number; quantity: number; currency: string }[], code?: string) {
    const currencies = new Set(items.map((i) => i.currency));
    if (currencies.size > 1) throw new AppError('mixed_currency');
    const currency = [...currencies][0] ?? 'USD';
    const subtotalMinor = items.reduce((s, i) => s + i.priceMinor * i.quantity, 0);
    let discountMinor = 0; let discount: string | null = null;
    if (code) {
      const [d] = await this.db.select().from(discountCodes).where(and(eq(discountCodes.code, code.trim().toUpperCase()), eq(discountCodes.active, true)));
      const now = new Date();
      if (!d || (d.validFrom && d.validFrom > now) || (d.validTo && d.validTo < now) || (d.maxRedemptions != null && d.redemptions >= d.maxRedemptions)) throw new AppError('invalid_discount_code');
      discountMinor = Math.min(subtotalMinor, d.percentOff ? Math.round((subtotalMinor * d.percentOff) / 100) : (d.amountOffMinor ?? 0));
      discount = d.code;
    }
    return { currency, subtotalMinor, discountMinor, totalMinor: subtotalMinor - discountMinor, discountCode: discount };
  }

  async checkout(userId: string, discountCode?: string) {
    const [u] = await this.db.select({ email: users.email }).from(users).where(eq(users.id, userId));
    const order = await this.db.transaction(async (tx) => {
      const [c] = await tx.select().from(carts).where(and(eq(carts.userId, userId), eq(carts.status, 'open'))).for('update');
      if (!c) throw new AppError('cart_empty');
      const items = await tx.select({ planCode: cartItems.planCode, quantity: cartItems.quantity, nameEn: servicePlans.nameEn, priceMinor: servicePlans.priceMinor, currency: servicePlans.currency })
        .from(cartItems).innerJoin(servicePlans, eq(servicePlans.code, cartItems.planCode)).where(and(eq(cartItems.cartId, c.id), eq(servicePlans.active, true)));
      if (!items.length) throw new AppError('cart_empty');
      const p = await this.price(items, discountCode);
      if (p.totalMinor <= 0) throw new AppError('zero_total_not_supported');
      if (p.discountCode) {
        const ok = await tx.update(discountCodes).set({ redemptions: sql`${discountCodes.redemptions} + 1` })
          .where(and(eq(discountCodes.code, p.discountCode), sql`(${discountCodes.maxRedemptions} IS NULL OR ${discountCodes.redemptions} < ${discountCodes.maxRedemptions})`)).returning();
        if (!ok.length) throw new AppError('invalid_discount_code');
      }
      const [o] = await tx.insert(orders).values({ userId, subtotalMinor: p.subtotalMinor, discountMinor: p.discountMinor, totalMinor: p.totalMinor, currency: p.currency, discountCode: p.discountCode }).returning();
      await tx.insert(orderItems).values(items.map((i) => ({ orderId: o.id, planCode: i.planCode, nameEn: i.nameEn, unitPriceMinor: i.priceMinor, quantity: i.quantity })));
      await tx.update(carts).set({ status: 'ordered' }).where(eq(carts.id, c.id));
      return { ...o, items };
    });
    const link = await this.payments.createPayment({ orderId: order.id, amountMinor: order.totalMinor, currency: order.currency, email: u.email,
      description: order.items.map((i) => i.nameEn).join(', '), returnUrl: `${config().APP_URL}/dashboard/orders/${order.id}` });
    await this.db.insert(payments).values({ orderId: order.id, provider: this.payments.name, providerRef: link.providerRef, paymentUrl: link.paymentUrl, status: 'pending', amountMinor: order.totalMinor, currency: order.currency });
    await this.audit.log({ actorId: userId, action: 'order.create', entity: 'order', entityId: order.id, meta: { total: order.totalMinor, currency: order.currency } });
    return { orderId: order.id, paymentUrl: link.paymentUrl, totalMinor: order.totalMinor, currency: order.currency };
  }

  /** Retry a failed or abandoned payment for the same order with a new link. */
  async retryPayment(userId: string, orderId: string) {
    const [o] = await this.db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
    if (!o) throw notFound('order_not_found');
    if (o.status === 'paid') throw conflict('order_already_paid');
    const [u] = await this.db.select({ email: users.email }).from(users).where(eq(users.id, userId));
    const link = await this.payments.createPayment({ orderId: o.id, amountMinor: o.totalMinor, currency: o.currency, email: u.email, description: `Order ${o.id.slice(0, 8)}`, returnUrl: `${config().APP_URL}/dashboard/orders/${o.id}` });
    await this.db.transaction(async (tx) => {
      await tx.update(payments).set({ status: 'cancelled', updatedAt: new Date() }).where(and(eq(payments.orderId, o.id), inArray(payments.status, ['created', 'pending'])));
      await tx.insert(payments).values({ orderId: o.id, provider: this.payments.name, providerRef: link.providerRef, paymentUrl: link.paymentUrl, status: 'pending', amountMinor: o.totalMinor, currency: o.currency });
      await tx.update(orders).set({ status: 'pending' }).where(eq(orders.id, o.id));
    });
    return { orderId: o.id, paymentUrl: link.paymentUrl };
  }

  /** Verified webhook: signature checked, stored once by event id, applied idempotently. */
  async handleWebhook(provider: string, rawBody: Buffer, headers: Record<string, string | string[] | undefined>) {
    if (provider !== this.payments.name) throw notFound('unknown_provider');
    let ev: PaymentEvent;
    try { ev = this.payments.verifyWebhook(rawBody, headers); } catch (e) {
      await this.audit.log({ action: 'payment.webhook_rejected', entity: 'payment', meta: { provider, reason: (e as Error).message } });
      throw new AppError('invalid_signature', 400);
    }
    const ins = await this.db.insert(webhookEvents).values({ provider, eventId: ev.eventId, payload: ev.raw as object }).onConflictDoNothing().returning();
    if (!ins.length) return { duplicate: true };
    const r = await this.applyStatus(ev.providerRef, ev.status, ev.amountMinor, ev.currency, `webhook:${ev.eventId}`);
    await this.db.update(webhookEvents).set({ processedAt: new Date() }).where(and(eq(webhookEvents.provider, provider), eq(webhookEvents.eventId, ev.eventId)));
    return r;
  }

  private async applyStatus(providerRef: string, status: PayStatus, amountMinor: number, currency: string, via: string) {
    const result = await this.db.transaction(async (tx) => {
      const [p] = await tx.select().from(payments).where(and(eq(payments.provider, this.payments.name), eq(payments.providerRef, providerRef))).for('update');
      if (!p) throw notFound('payment_not_found');
      const [o] = await tx.select().from(orders).where(eq(orders.id, p.orderId)).for('update');
      if (status === 'succeeded' && (amountMinor !== p.amountMinor || currency !== p.currency)) {
        await tx.update(payments).set({ status: 'unknown', updatedAt: new Date() }).where(eq(payments.id, p.id));
        await this.audit.log({ action: 'payment.amount_mismatch', entity: 'payment', entityId: p.id, meta: { expected: [p.amountMinor, p.currency], got: [amountMinor, currency] } }, tx);
        return { orderId: o.id, applied: false, reason: 'amount_mismatch' };
      }
      if (p.status === 'succeeded' || o.status === 'paid') return { orderId: o.id, applied: false, reason: 'already_paid' };
      await tx.update(payments).set({ status, updatedAt: new Date() }).where(eq(payments.id, p.id));
      if (status === 'succeeded') {
        await tx.update(orders).set({ status: 'paid', paidAt: new Date() }).where(eq(orders.id, o.id));
        // Entitlement activation only after confirmed payment. Unique (order, kind) makes this replay-safe.
        const lines = await tx.select({ code: orderItems.planCode, qty: orderItems.quantity, grants: servicePlans.grants }).from(orderItems).innerJoin(servicePlans, eq(servicePlans.code, orderItems.planCode)).where(eq(orderItems.orderId, o.id));
        const merged = new Map<string, Grant>();
        for (const l of lines) for (const g of l.grants as Grant[]) {
          const m = merged.get(g.kind);
          merged.set(g.kind, { kind: g.kind, quota: g.quota == null || m?.quota === null ? null : (m?.quota ?? 0) + g.quota * l.qty, days: Math.max(m?.days ?? 0, g.days ?? 0) || null });
        }
        for (const g of merged.values()) {
          await tx.insert(entitlements).values({ userId: o.userId, orderId: o.id, kind: g.kind, quotaTotal: g.quota ?? null, expiresAt: g.days ? new Date(Date.now() + g.days * 86400_000) : null })
            .onConflictDoNothing({ target: [entitlements.orderId, entitlements.kind] });
        }
        await this.outbox.add(tx, 'order.paid', { orderId: o.id });
        await this.outbox.add(tx, 'invoice.create', { orderId: o.id });
        const [u] = await tx.select({ email: users.email }).from(users).where(eq(users.id, o.userId));
        await this.outbox.add(tx, 'crm.lead', { userId: o.userId, email: u.email, source: 'purchase', detail: { orderId: o.id, total: o.totalMinor, currency: o.currency, plans: lines.map((l) => l.code) } });
      } else if (status === 'failed' || status === 'cancelled') {
        if (o.status === 'pending') await tx.update(orders).set({ status: 'failed' }).where(eq(orders.id, o.id));
      }
      await this.audit.log({ action: `payment.${status}`, entity: 'payment', entityId: p.id, meta: { orderId: o.id, via } }, tx);
      return { orderId: o.id, applied: true, status, notifyFailed: status === 'failed' ? o.userId : null };
    });
    await this.outbox.kick();
    if ('notifyFailed' in result && result.notifyFailed) {
      const [u] = await this.db.select({ email: users.email, locale: users.locale }).from(users).where(eq(users.id, result.notifyFailed));
      await this.email.sendTemplate(u.email, 'payment_failed', u.locale as Locale, { order: result.orderId.slice(0, 8).toUpperCase(), url: `${config().APP_URL}/dashboard/orders/${result.orderId}` }, `payfail-${providerRef}`);
    }
    return result;
  }

  /** Next-action email after payment (HLD s07). */
  async afterPaid(orderId: string) {
    const [o] = await this.db.select().from(orders).where(eq(orders.id, orderId));
    const [u] = await this.db.select({ email: users.email, locale: users.locale }).from(users).where(eq(users.id, o.userId));
    const items = await this.db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    const next = items.map((i) => NEXT_ACTION[i.planCode] ?? '').filter(Boolean).join('\n');
    await this.email.sendTemplate(u.email, 'order_paid', u.locale as Locale, { order: orderId.slice(0, 8).toUpperCase(), amount: money(o.totalMinor, o.currency), items: items.map((i) => i.nameEn).join(', '), next }, `paid-${orderId}`);
  }

  /** Invoice via the client's invoice tool; queued with retries and tracked per order. */
  async createInvoice(orderId: string) {
    const [existing] = await this.db.select().from(invoices).where(eq(invoices.orderId, orderId));
    if (existing?.status === 'issued') return existing;
    const [o] = await this.db.select().from(orders).where(eq(orders.id, orderId));
    const [u] = await this.db.select({ email: users.email, locale: users.locale, name: seekerProfiles.fullName }).from(users).leftJoin(seekerProfiles, eq(seekerProfiles.userId, users.id)).where(eq(users.id, o.userId));
    const items = await this.db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    const [row] = existing ? [existing] : await this.db.insert(invoices).values({ orderId, provider: this.invoicesProvider.name }).onConflictDoNothing().returning();
    try {
      const r = await this.invoicesProvider.create({ orderId, customerEmail: u.email, customerName: u.name, currency: o.currency, discountMinor: o.discountMinor, lines: items.map((i) => ({ name: i.nameEn, unitMinor: i.unitPriceMinor, qty: i.quantity })) });
      const [inv] = await this.db.update(invoices).set({ status: 'issued', providerRef: r.providerRef, number: r.number, url: r.url, attempts: sql`${invoices.attempts} + 1`, lastError: null }).where(eq(invoices.orderId, orderId)).returning();
      await this.email.sendTemplate(u.email, 'invoice_issued', u.locale as Locale, { number: r.number, url: r.url }, `inv-${orderId}`);
      return inv;
    } catch (e) {
      await this.db.update(invoices).set({ status: 'failed', attempts: sql`${invoices.attempts} + 1`, lastError: (e as Error).message.slice(0, 500) }).where(eq(invoices.orderId, orderId));
      throw e; // queue retries with backoff; failures stay visible in admin
    }
  }

  /** Reconcile payments stuck in pending for over 30 minutes against the gateway. */
  async reconcile() {
    const stuck = await this.db.select().from(payments).where(and(eq(payments.status, 'pending'), lt(payments.createdAt, new Date(Date.now() - 30 * 60_000)))).limit(100);
    let changed = 0;
    for (const p of stuck) {
      try {
        const s = await this.payments.fetchStatus(p.providerRef!);
        if (s.status !== 'pending') { await this.applyStatus(p.providerRef!, s.status, s.amountMinor, s.currency, 'reconcile'); changed++; }
      } catch (e) { this.log.warn(`reconcile ${p.id}: ${(e as Error).message}`); }
    }
    return { checked: stuck.length, changed };
  }

  orders(userId: string) {
    return this.db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  }
  async order(userId: string | null, id: string) {
    const [o] = await this.db.select().from(orders).where(userId ? and(eq(orders.id, id), eq(orders.userId, userId)) : eq(orders.id, id));
    if (!o) throw notFound('order_not_found');
    const [items, pays, [inv], ents] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, id)),
      this.db.select({ id: payments.id, status: payments.status, paymentUrl: payments.paymentUrl, createdAt: payments.createdAt }).from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt)),
      this.db.select().from(invoices).where(eq(invoices.orderId, id)),
      this.db.select().from(entitlements).where(eq(entitlements.orderId, id)),
    ]);
    return { ...o, items, payments: pays, invoice: inv ?? null, entitlements: ents };
  }
  adminOrders(status?: string) {
    return this.db.select({ o: orders, email: users.email }).from(orders).innerJoin(users, eq(users.id, orders.userId))
      .where(status ? eq(orders.status, status as never) : undefined).orderBy(desc(orders.createdAt)).limit(200);
  }
  failedInvoices() {
    return this.db.select().from(invoices).where(eq(invoices.status, 'failed')).orderBy(desc(invoices.createdAt));
  }
}
