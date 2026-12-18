import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { entitlements, type Db } from '@kc/db';
import { AuditService } from '../common/audit.service.js';
import { forbidden, notFound } from '../common/errors.js';
import { DB } from '../common/tokens.js';

export type EntKind = typeof entitlements.$inferSelect['kind'];

/** Paid services are enabled only by entitlements, which are created only after confirmed payment or an audited admin grant. */
@Injectable()
export class EntitlementsService {
  constructor(@Inject(DB) private db: Db, private audit: AuditService) {}

  private active(userId: string, kind: EntKind) {
    return and(eq(entitlements.userId, userId), eq(entitlements.kind, kind), eq(entitlements.status, 'active'),
      sql`${entitlements.startsAt} <= now()`, or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, new Date())));
  }

  list(userId: string) {
    return this.db.select().from(entitlements).where(eq(entitlements.userId, userId)).orderBy(asc(entitlements.createdAt));
  }

  async find(userId: string, kind: EntKind) {
    const [e] = await this.db.select().from(entitlements)
      .where(and(this.active(userId, kind), or(isNull(entitlements.quotaTotal), sql`${entitlements.quotaUsed} < ${entitlements.quotaTotal}`)))
      .orderBy(asc(entitlements.expiresAt)).limit(1);
    return e ?? null;
  }

  async require(userId: string, kind: EntKind) {
    const e = await this.find(userId, kind);
    if (!e) throw forbidden(`entitlement_required:${kind}`);
    return e;
  }

  /** Atomically use one unit of quota; fails if another request used the last unit first. */
  async consume(userId: string, kind: EntKind): Promise<string> {
    const r = await this.db.execute<{ id: string }>(sql`
      UPDATE entitlements SET quota_used = quota_used + 1
      WHERE id = (
        SELECT id FROM entitlements
        WHERE user_id = ${userId} AND kind = ${kind} AND status = 'active' AND starts_at <= now()
          AND (expires_at IS NULL OR expires_at > now()) AND (quota_total IS NULL OR quota_used < quota_total)
        ORDER BY expires_at NULLS LAST LIMIT 1 FOR UPDATE SKIP LOCKED)
      RETURNING id`);
    if (!r.rows[0]) throw forbidden(`entitlement_required:${kind}`);
    return r.rows[0].id;
  }

  /** Give a unit back when the paid work failed (e.g. the AI request errored). */
  async refund(entitlementId: string) {
    await this.db.execute(sql`UPDATE entitlements SET quota_used = greatest(quota_used - 1, 0) WHERE id = ${entitlementId}`);
  }

  async grant(adminId: string, i: { userId: string; kind: EntKind; quotaTotal?: number | null; days?: number | null; reason: string }, ip: string | null) {
    const [e] = await this.db.insert(entitlements).values({ userId: i.userId, kind: i.kind, quotaTotal: i.quotaTotal ?? null,
      expiresAt: i.days ? new Date(Date.now() + i.days * 86400_000) : null, grantedBy: adminId }).returning();
    await this.audit.log({ actorId: adminId, action: 'entitlement.grant', entity: 'entitlement', entityId: e.id, meta: { ...i }, ip });
    return e;
  }

  async revoke(adminId: string, id: string, reason: string, ip: string | null) {
    const [e] = await this.db.update(entitlements).set({ status: 'revoked' }).where(eq(entitlements.id, id)).returning();
    if (!e) throw notFound('entitlement_not_found');
    await this.audit.log({ actorId: adminId, action: 'entitlement.revoke', entity: 'entitlement', entityId: id, meta: { reason }, ip });
    return e;
  }
}
