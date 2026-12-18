import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'drizzle-orm';
import type { Db } from '@kc/db';
import { DB } from '../common/tokens.js';
import { gatewayEvent, seedPlans, seeker, sentTo, staff, start, type Ctx } from '../test/harness.js';
import { EntitlementsService } from './entitlements.service.js';
import { SandboxInvoices } from './providers.js';
import { OutboxService } from '../common/outbox.service.js';

let ctx: Ctx; let db: Db;
before(async () => { ctx = await start(); db = ctx.app.get(DB); await seedPlans(ctx); });
after(() => ctx.close());

const refOf = async (orderId: string) => (await db.execute<{ provider_ref: string }>(sql`select provider_ref from payments where order_id=${orderId} order by created_at desc limit 1`)).rows[0].provider_ref;

describe('cart and checkout', () => {
  test('prices come from the server; discount validated; cart closes on checkout', async () => {
    const s = await seeker(ctx.base);
    await db.execute(sql`insert into discount_codes (code, percent_off, max_redemptions) values ('WELCOME10', 10, 1)`);
    const c = await s.req('PUT', '/cart/items/career_navigator', { quantity: 1, priceMinor: 1 });
    assert.equal(c.status, 400, 'unknown fields such as a client price are rejected');
    await s.req('PUT', '/cart/items/career_navigator', { quantity: 1 });
    const cart = await s.get('/cart?discount=welcome10');
    assert.equal(cart.body.subtotalMinor, 23900);
    assert.equal(cart.body.discountMinor, 2390);
    assert.equal((await s.get('/cart?discount=NOPE')).body.error, 'invalid_discount_code');
    const co = await s.post('/checkout', { discountCode: 'WELCOME10' });
    assert.equal(co.status, 201);
    assert.equal(co.body.totalMinor, 21510);
    assert.match(co.body.paymentUrl, /payments\/sandbox\//);
    assert.equal((await s.post('/checkout')).body.error, 'cart_empty');
    // single-use code is now exhausted
    const s2 = await seeker(ctx.base);
    await s2.req('PUT', '/cart/items/interview_prep', { quantity: 1 });
    assert.equal((await s2.post('/checkout', { discountCode: 'WELCOME10' })).body.error, 'invalid_discount_code');
  });
});

describe('payments', () => {
  test('successful payment activates entitlements once, emails next action and invoice, marks lead customer', async () => {
    const s = await seeker(ctx.base);
    await s.req('PUT', '/cart/items/leadership_aid', { quantity: 1 });
    const co = await s.post('/checkout');
    assert.equal((await s.get('/me/entitlements')).body.length, 0, 'nothing before payment');
    const ref = await refOf(co.body.orderId);
    const evt = { id: 'evt_success_1', payment: ref, status: 'succeeded', amount: 122900, currency: 'USD' };
    assert.equal((await gatewayEvent(ctx.base, evt)).status, 200);
    const ents = (await s.get('/me/entitlements')).body as { kind: string }[];
    assert.deepEqual(ents.map((e) => e.kind).sort(), ['ai_cv_tailoring', 'career_navigator', 'leadership_aid', 'linkedin_optimization', 'resume_writing']);
    const order = await s.get(`/me/orders/${co.body.orderId}`);
    assert.equal(order.body.status, 'paid');
    assert.equal(order.body.invoice.status, 'issued');
    const mails = sentTo(s.email).map((m) => m.tags?.template);
    assert.ok(mails.includes('order_paid') && mails.includes('invoice_issued'));
    assert.match(sentTo(s.email).find((m) => m.tags?.template === 'order_paid')!.text, /advisor will email you/);
    const lead = await db.execute(sql`select status from leads where user_id=${s.userId}`);
    assert.equal(lead.rows[0].status, 'customer');

    // Replays: identical event, and a new event id for the same payment
    const r1 = await gatewayEvent(ctx.base, evt);
    assert.equal(r1.body.duplicate, true);
    const r2 = await gatewayEvent(ctx.base, { ...evt, id: 'evt_success_2' });
    assert.equal(r2.body.reason, 'already_paid');
    assert.equal((await s.get('/me/entitlements')).body.length, 5);
    assert.equal(sentTo(s.email).filter((m) => m.tags?.template === 'order_paid').length, 1);
  });

  test('failed payment: no entitlements, failure email, retry with a new link then succeed', async () => {
    const s = await seeker(ctx.base);
    await s.req('PUT', '/cart/items/resume_writing', { quantity: 1 });
    const co = await s.post('/checkout');
    const ref = await refOf(co.body.orderId);
    await gatewayEvent(ctx.base, { payment: ref, status: 'failed', amount: 19900, currency: 'USD' });
    assert.equal((await s.get(`/me/orders/${co.body.orderId}`)).body.status, 'failed');
    assert.equal((await s.get('/me/entitlements')).body.length, 0);
    assert.ok(sentTo(s.email).some((m) => m.tags?.template === 'payment_failed'));
    const retry = await s.post(`/me/orders/${co.body.orderId}/retry`);
    const ref2 = await refOf(co.body.orderId);
    assert.notEqual(ref2, ref);
    assert.ok(retry.body.paymentUrl.includes(ref2));
    await gatewayEvent(ctx.base, { payment: ref2, status: 'succeeded', amount: 19900, currency: 'USD' });
    assert.equal((await s.get(`/me/orders/${co.body.orderId}`)).body.status, 'paid');
    assert.equal((await s.get('/me/entitlements')).body.length, 2);
  });

  test('bad, missing or stale signatures and wrong amounts are rejected', async () => {
    const s = await seeker(ctx.base);
    await s.req('PUT', '/cart/items/interview_prep', { quantity: 1 });
    const co = await s.post('/checkout');
    const ref = await refOf(co.body.orderId);
    const e = { payment: ref, status: 'succeeded', amount: 11900, currency: 'USD' };
    assert.equal((await gatewayEvent(ctx.base, e, { secret: 'wrong' })).status, 400);
    assert.equal((await gatewayEvent(ctx.base, e, { t: Math.floor(Date.now() / 1000) - 3600 })).status, 400);
    const unsigned = await fetch(`${ctx.base}/webhooks/payments/sandbox`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'x', ...e }) });
    assert.equal(unsigned.status, 400);
    const mismatch = await gatewayEvent(ctx.base, { ...e, amount: 100 });
    assert.equal(mismatch.body.reason, 'amount_mismatch');
    assert.equal((await s.get('/me/entitlements')).body.length, 0);
    const rejected = await db.execute(sql`select count(*)::int n from audit_logs where action='payment.webhook_rejected'`);
    assert.equal(rejected.rows[0].n, 3);
  });

  test('invoice tool failure is retried and tracked', async () => {
    const s = await seeker(ctx.base);
    await s.req('PUT', '/cart/items/interview_prep', { quantity: 1 });
    const co = await s.post('/checkout');
    SandboxInvoices.failNext = 1;
    await gatewayEvent(ctx.base, { payment: await refOf(co.body.orderId), status: 'succeeded', amount: 11900, currency: 'USD' });
    let o = (await s.get(`/me/orders/${co.body.orderId}`)).body;
    assert.equal(o.status, 'paid', 'payment is not undone by an invoice failure');
    assert.equal(o.invoice.status, 'failed');
    const admin = await staff(ctx, 'admin');
    assert.equal((await admin.get('/admin/invoices/failed')).body.length, 1);
    await db.execute(sql`update outbox_events set available_at = now() where processed_at is null`);
    await ctx.app.get(OutboxService).drain();
    o = (await s.get(`/me/orders/${co.body.orderId}`)).body;
    assert.equal(o.invoice.status, 'issued');
    assert.equal(o.invoice.attempts, 2);
  });
});

describe('entitlements', () => {
  test('quota is consumed atomically and admin grants are audited', async () => {
    const s = await seeker(ctx.base);
    const admin = await staff(ctx, 'admin');
    const g = await admin.post('/admin/entitlements', { userId: s.userId, kind: 'ai_cv_tailoring', quotaTotal: 3, reason: 'goodwill credit' });
    assert.equal(g.status, 201);
    const ents = ctx.app.get(EntitlementsService);
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => ents.consume(s.userId, 'ai_cv_tailoring')));
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 3);
    const a = await db.execute(sql`select count(*)::int n from audit_logs where action='entitlement.grant'`);
    assert.equal(a.rows[0].n, 1);
    assert.equal((await s.post('/admin/entitlements', { userId: s.userId, kind: 'ai_cv_tailoring', quotaTotal: 100, reason: 'self grant' })).status, 403);
  });
});
