import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req, Res, Query } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { ClientIp, CurrentUser, Public, Roles, type AuthUser } from '../common/auth.js';
import { forbidden } from '../common/errors.js';
import { body } from '../common/zod.js';
import { QueueService } from '../common/queue.service.js';
import { CommerceService } from './commerce.service.js';
import { EntitlementsService } from './entitlements.service.js';
import { SandboxPayments, signPayload } from './providers.js';

const Kind = z.enum(['resume_writing', 'linkedin_optimization', 'interview_prep', 'career_navigator', 'leadership_aid', 'ai_cv_tailoring']);

@Controller()
export class CommerceController {
  constructor(private c: CommerceService, private ents: EntitlementsService, private queues: QueueService) {}

  @Public() @Get('plans') plans() { return this.c.plans(); }

  @Roles('seeker') @Get('cart') cart(@CurrentUser() u: AuthUser, @Query('discount') d?: string) { return this.c.cart(u.id, d); }
  @Roles('seeker') @Put('cart/items/:plan')
  setItem(@CurrentUser() u: AuthUser, @Param('plan') plan: string, @Body(body(z.object({ quantity: z.number().int().min(0).max(5) }).strict())) b: { quantity: number }) { return this.c.setItem(u.id, plan, b.quantity); }
  @Roles('seeker') @Delete('cart/items/:plan')
  removeItem(@CurrentUser() u: AuthUser, @Param('plan') plan: string) { return this.c.setItem(u.id, plan, 0); }
  @Roles('seeker') @Post('checkout') @HttpCode(201)
  checkout(@CurrentUser() u: AuthUser, @Body(body(z.object({ discountCode: z.string().max(40).optional() }))) b: { discountCode?: string }) { return this.c.checkout(u.id, b.discountCode); }
  @Roles('seeker') @Get('me/orders') orders(@CurrentUser() u: AuthUser) { return this.c.orders(u.id); }
  @Roles('seeker') @Get('me/orders/:id') order(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.c.order(u.id, id); }
  @Roles('seeker') @Post('me/orders/:id/retry') @HttpCode(200) retry(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.c.retryPayment(u.id, id); }
  @Roles('seeker') @Get('me/entitlements') mine(@CurrentUser() u: AuthUser) { return this.ents.list(u.id); }

  /** Gateway callbacks. Raw body is required for signature verification. */
  @Public() @Post('webhooks/payments/:provider') @HttpCode(200)
  webhook(@Param('provider') provider: string, @Req() req: Request & { rawBody?: Buffer }) {
    return this.c.handleWebhook(provider, req.rawBody ?? Buffer.from(''), req.headers);
  }

  // ----- sandbox gateway (never enabled in production) -----
  private sandboxOnly() {
    if (config().PAYMENT_PROVIDER !== 'sandbox' || (config().NODE_ENV === 'production' && process.env.SANDBOX_PAYMENTS !== '1')) throw forbidden('sandbox_disabled');
  }
  @Public() @Get('payments/sandbox/:ref')
  sandboxPage(@Param('ref') ref: string, @Res() res: Response) {
    this.sandboxOnly();
    const s = SandboxPayments.state.get(ref);
    const amount = s ? `${s.currency} ${(s.amountMinor / 100).toFixed(2)}` : 'unknown';
    res.type('html').send(`<!doctype html><meta name=viewport content="width=device-width"><title>Sandbox payment</title>
<body style="font:16px system-ui;max-width:420px;margin:60px auto"><h1>Sandbox payment</h1><p>Test gateway. No money moves.</p><p>Amount: <b>${amount}</b></p>
<form method=post action="${ref}/succeed"><button>Pay successfully</button></form><br><form method=post action="${ref}/fail"><button>Decline payment</button></form></body>`);
  }
  @Public() @Post('payments/sandbox/:ref/:outcome')
  async sandboxOutcome(@Param('ref') ref: string, @Param('outcome') outcome: string, @Req() req: Request, @Res() res: Response) {
    this.sandboxOnly();
    const s = SandboxPayments.state.get(ref);
    if (!s) throw forbidden('unknown_payment');
    s.status = outcome === 'succeed' ? 'succeeded' : 'failed';
    const payload = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, payment: ref, status: s.status, amount: s.amountMinor, currency: s.currency });
    const base = `http://127.0.0.1:${config().PORT}${config().API_BASE_PATH ? "/" + config().API_BASE_PATH : ""}`; // call ourselves directly, not through the web proxy
    await fetch(`${base}/webhooks/payments/sandbox`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-kc-signature': signPayload(config().PAYMENT_WEBHOOK_SECRET, payload) }, body: payload });
    res.redirect(303, `${config().APP_URL}/dashboard/orders?payment=${s.status}`);
  }

  // ----- admin -----
  @Roles('admin') @Get('admin/orders') adminOrders(@Query('status') status?: string) { return this.c.adminOrders(status); }
  @Roles('admin') @Get('admin/orders/:id') adminOrder(@Param('id', ParseUUIDPipe) id: string) { return this.c.order(null, id); }
  @Roles('admin') @Get('admin/invoices/failed') failed() { return this.c.failedInvoices(); }
  @Roles('admin') @Post('admin/invoices/:orderId/retry') @HttpCode(202)
  retryInvoice(@Param('orderId', ParseUUIDPipe) id: string) { return this.queues.enqueue('invoice.create', { orderId: id }, { jobId: `inv-retry-${id}-${Date.now()}` }); }
  @Roles('admin') @Post('admin/entitlements') @HttpCode(201)
  grant(@CurrentUser() u: AuthUser, @Body(body(z.object({ userId: z.string().uuid(), kind: Kind, quotaTotal: z.number().int().positive().nullish(), days: z.number().int().positive().nullish(), reason: z.string().min(3).max(300) }))) b: { userId: string; kind: z.infer<typeof Kind>; quotaTotal?: number | null; days?: number | null; reason: string }, @ClientIp() ip: string | null) {
    return this.ents.grant(u.id, b, ip);
  }
  @Roles('admin') @Post('admin/entitlements/:id/revoke') @HttpCode(200)
  revoke(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(body(z.object({ reason: z.string().min(3).max(300) }))) b: { reason: string }, @ClientIp() ip: string | null) {
    return this.ents.revoke(u.id, id, b.reason, ip);
  }
}
