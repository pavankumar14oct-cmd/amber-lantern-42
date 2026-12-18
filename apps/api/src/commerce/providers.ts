import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

/**
 * Payment and invoice adapters (HLD s07/s11). The client has not chosen the GCC gateway or invoice tool yet,
 * so only the sandbox implementations exist. A real gateway adapter implements the same interface:
 * create a payment link, verify a signed webhook, and look up a payment's status for reconciliation.
 */
export type PayStatus = 'pending' | 'succeeded' | 'failed' | 'cancelled';
export interface PaymentEvent { eventId: string; providerRef: string; status: PayStatus; amountMinor: number; currency: string; raw: unknown }
export interface PaymentProvider {
  name: string;
  createPayment(o: { orderId: string; amountMinor: number; currency: string; email: string; description: string; returnUrl: string }): Promise<{ providerRef: string; paymentUrl: string }>;
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): PaymentEvent;
  fetchStatus(providerRef: string): Promise<{ status: PayStatus; amountMinor: number; currency: string }>;
}

export class WebhookSignatureError extends Error {}

/** Signature scheme used by the sandbox: `t=<unix>,v1=<hex hmac(secret, t + "." + body)>`, 5-minute tolerance. */
export function signPayload(secret: string, body: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;
}
export function verifySignature(secret: string, rawBody: Buffer, header: string | undefined, toleranceSec = 300) {
  const parts = Object.fromEntries((header ?? '').split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t);
  if (!t || !parts.v1) throw new WebhookSignatureError('missing signature');
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) throw new WebhookSignatureError('stale signature');
  const expected = createHmac('sha256', secret).update(`${t}.`).update(rawBody).digest();
  const got = Buffer.from(parts.v1, 'hex');
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) throw new WebhookSignatureError('bad signature');
}

/** In-house sandbox: payment page served by the API, webhooks signed like a real gateway. */
export class SandboxPayments implements PaymentProvider {
  name = 'sandbox';
  static state = new Map<string, { status: PayStatus; amountMinor: number; currency: string }>();
  async createPayment(o: { orderId: string; amountMinor: number; currency: string }) {
    const providerRef = `sbx_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    SandboxPayments.state.set(providerRef, { status: 'pending', amountMinor: o.amountMinor, currency: o.currency });
    return { providerRef, paymentUrl: `${process.env.API_PUBLIC_URL ?? ''}/payments/sandbox/${providerRef}` };
  }
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): PaymentEvent {
    verifySignature(config().PAYMENT_WEBHOOK_SECRET, rawBody, headers['x-kc-signature'] as string | undefined);
    const b = JSON.parse(rawBody.toString('utf8'));
    return { eventId: b.id, providerRef: b.payment, status: b.status, amountMinor: b.amount, currency: b.currency, raw: b };
  }
  async fetchStatus(ref: string) {
    const s = SandboxPayments.state.get(ref);
    if (!s) throw new Error('unknown payment');
    return s;
  }
}

export interface InvoiceProvider {
  name: string;
  create(o: { orderId: string; customerEmail: string; customerName: string | null; lines: { name: string; unitMinor: number; qty: number }[]; currency: string; discountMinor: number }): Promise<{ providerRef: string; number: string; url: string }>;
}
export class SandboxInvoices implements InvoiceProvider {
  name = 'sandbox';
  static failNext = 0;
  private seq = 1000;
  async create(o: { orderId: string }) {
    if (SandboxInvoices.failNext > 0) { SandboxInvoices.failNext--; throw new Error('invoice tool unavailable'); }
    const n = `KC-INV-${++this.seq}`;
    return { providerRef: `inv_${o.orderId.slice(0, 8)}`, number: n, url: `${config().APP_URL}/dashboard/orders/${o.orderId}` };
  }
}

export function makePaymentProvider(): PaymentProvider {
  if (config().PAYMENT_PROVIDER === 'sandbox') return new SandboxPayments();
  throw new Error(`payment provider "${config().PAYMENT_PROVIDER}" has no adapter yet; the client must choose a GCC gateway`);
}
export function makeInvoiceProvider(): InvoiceProvider {
  if (config().INVOICE_PROVIDER === 'sandbox') return new SandboxInvoices();
  throw new Error(`invoice provider "${config().INVOICE_PROVIDER}" has no adapter yet; the client must supply the invoice tool API`);
}
