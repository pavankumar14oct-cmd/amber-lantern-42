import { Inject, Injectable } from '@nestjs/common';
import { auditLogs, type Db } from '@kc/db';
import { DB } from './tokens.js';

export interface AuditEntry { actorId?: string | null; action: string; entity: string; entityId?: string | null; meta?: Record<string, unknown>; ip?: string | null }

/** HLD s10: record who viewed, changed or exported sensitive data; credit and payment events. */
@Injectable()
export class AuditService {
  constructor(@Inject(DB) private db: Db) {}
  async log(e: AuditEntry, tx: Pick<Db, 'insert'> = this.db) {
    await tx.insert(auditLogs).values({ actorId: e.actorId ?? null, action: e.action, entity: e.entity, entityId: e.entityId ?? null, meta: e.meta ?? {}, ip: e.ip ?? null });
  }
}
