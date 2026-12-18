import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import ExcelJS from 'exceljs';
import { applications, employers, employerUsers, entitlements, jobs, leadActivities, leadAssignments, leads, orders, seekerProfiles, users, type Db } from '@kc/db';
import type { AuthUser } from '../common/auth.js';
import { AuditService } from '../common/audit.service.js';
import { normEmail } from '../common/crypto.js';
import { AppError, conflict, notFound } from '../common/errors.js';
import { DB } from '../common/tokens.js';

type LeadStatus = typeof leads.$inferSelect['status'];

@Injectable()
export class CrmService {
  constructor(@Inject(DB) private db: Db, private audit: AuditService) {}

  /** HLD s06: enforce assignment checks on every request. Staff see only their own leads; admin sees all. */
  private scope(u: AuthUser): SQL | undefined { return u.role === 'admin' ? undefined : eq(leads.ownerId, u.id); }

  async list(u: AuthUser, f: { status?: LeadStatus; q?: string; owner?: string; unassigned?: boolean; page: number }) {
    const where = and(
      this.scope(u),
      f.status ? eq(leads.status, f.status) : undefined,
      f.q ? or(ilike(leads.emailNorm, `%${f.q}%`), ilike(leads.name, `%${f.q}%`), ilike(leads.phoneNorm, `%${f.q}%`)) : undefined,
      u.role === 'admin' && f.owner ? eq(leads.ownerId, f.owner) : undefined,
      u.role === 'admin' && f.unassigned ? isNull(leads.ownerId) : undefined,
    );
    const [items, [{ total }]] = await Promise.all([
      this.db.select({ id: leads.id, name: leads.name, email: leads.emailNorm, phone: leads.phoneNorm, source: leads.source, status: leads.status,
        ownerId: leads.ownerId, ownerEmail: sql<string | null>`(select email from users o where o.id = "leads"."owner_id")`, createdAt: leads.createdAt, updatedAt: leads.updatedAt,
        lastActivity: sql<string | null>`(select max(created_at) from lead_activities a where a.lead_id = "leads"."id")` })
        .from(leads).where(where).orderBy(desc(leads.updatedAt)).limit(50).offset((f.page - 1) * 50),
      this.db.select({ total: sql<number>`count(*)::int` }).from(leads).where(where),
    ]);
    return { items, total, page: f.page };
  }

  async dashboard(u: AuthUser) {
    const rows = await this.db.select({ status: leads.status, n: sql<number>`count(*)::int` }).from(leads).where(this.scope(u)).groupBy(leads.status);
    const recent = await this.db.select({ id: leadActivities.id, leadId: leadActivities.leadId, kind: leadActivities.kind, createdAt: leadActivities.createdAt, name: leads.name })
      .from(leadActivities).innerJoin(leads, eq(leads.id, leadActivities.leadId)).where(this.scope(u)).orderBy(desc(leadActivities.id)).limit(20);
    const unassigned = u.role === 'admin' ? (await this.db.select({ n: sql<number>`count(*)::int` }).from(leads).where(isNull(leads.ownerId)))[0].n : undefined;
    return { byStatus: Object.fromEntries(rows.map((r) => [r.status, r.n])), recent, unassigned };
  }

  private async getScoped(u: AuthUser, id: string) {
    const [l] = await this.db.select().from(leads).where(and(eq(leads.id, id), this.scope(u)));
    if (!l) throw notFound('lead_not_found'); // identical for "missing" and "not yours"
    return l;
  }

  async get(u: AuthUser, id: string, ip: string | null) {
    const l = await this.getScoped(u, id);
    const [activities, history, profile, apps, ords, ents] = await Promise.all([
      this.db.select().from(leadActivities).where(eq(leadActivities.leadId, id)).orderBy(desc(leadActivities.id)).limit(200),
      this.db.select().from(leadAssignments).where(eq(leadAssignments.leadId, id)).orderBy(desc(leadAssignments.id)),
      l.userId ? this.db.select().from(seekerProfiles).where(eq(seekerProfiles.userId, l.userId)).then((r) => r[0] ?? null) : null,
      l.userId ? this.db.select({ id: applications.id, status: applications.status, via: applications.via, createdAt: applications.createdAt, title: jobs.title, employer: jobs.employer })
        .from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).where(eq(applications.userId, l.userId)).orderBy(desc(applications.createdAt)) : [],
      l.userId ? this.db.select().from(orders).where(eq(orders.userId, l.userId)).orderBy(desc(orders.createdAt)) : [],
      l.userId ? this.db.select().from(entitlements).where(eq(entitlements.userId, l.userId)) : [],
    ]);
    await this.audit.log({ actorId: u.id, action: 'lead.view', entity: 'lead', entityId: id, ip });
    return { ...l, profile, activities, assignmentHistory: history, applications: apps, orders: ords, entitlements: ents };
  }

  async addNote(u: AuthUser, id: string, text: string) {
    await this.getScoped(u, id);
    const [a] = await this.db.insert(leadActivities).values({ leadId: id, kind: 'note', actorId: u.id, body: { text } }).returning();
    await this.db.update(leads).set({ updatedAt: new Date() }).where(eq(leads.id, id));
    return a;
  }

  async setStatus(u: AuthUser, id: string, status: LeadStatus) {
    const l = await this.getScoped(u, id);
    await this.db.transaction(async (tx) => {
      await tx.update(leads).set({ status, updatedAt: new Date() }).where(eq(leads.id, id));
      await tx.insert(leadActivities).values({ leadId: id, kind: 'status', actorId: u.id, body: { from: l.status, to: status } });
    });
    return { id, status };
  }

  /** Admin: transfer ownership atomically, logging previous and new owner (HLD s06). */
  async transfer(admin: AuthUser, leadIds: string[], toOwnerId: string | null, ip: string | null) {
    if (toOwnerId) {
      const [o] = await this.db.select().from(users).where(and(eq(users.id, toOwnerId), inArray(users.role, ['staff', 'admin']), eq(users.status, 'active')));
      if (!o) throw new AppError('invalid_owner');
    }
    return this.db.transaction(async (tx) => {
      const rows = await tx.select().from(leads).where(inArray(leads.id, leadIds)).orderBy(leads.id).for('update');
      if (rows.length !== new Set(leadIds).size) throw notFound('lead_not_found');
      for (const l of rows) {
        if (l.ownerId === toOwnerId) continue;
        await tx.update(leads).set({ ownerId: toOwnerId, updatedAt: new Date() }).where(eq(leads.id, l.id));
        await tx.insert(leadAssignments).values({ leadId: l.id, fromOwnerId: l.ownerId, toOwnerId, byUserId: admin.id });
        await tx.insert(leadActivities).values({ leadId: l.id, kind: 'assigned', actorId: admin.id, body: { from: l.ownerId, to: toOwnerId } });
        await this.audit.log({ actorId: admin.id, action: 'lead.transfer', entity: 'lead', entityId: l.id, meta: { from: l.ownerId, to: toOwnerId }, ip }, tx);
      }
      return { transferred: rows.filter((l) => l.ownerId !== toOwnerId).length };
    });
  }

  /** Admin-only Excel export; every export is audited with its filter and row count. */
  async exportXlsx(admin: AuthUser, f: { status?: LeadStatus; owner?: string }, ip: string | null): Promise<Buffer> {
    const rows = await this.db.select({ id: leads.id, name: leads.name, email: leads.emailNorm, phone: leads.phoneNorm, source: leads.source, status: leads.status,
      owner: sql<string | null>`(select email from users o where o.id = "leads"."owner_id")`, createdAt: leads.createdAt, updatedAt: leads.updatedAt })
      .from(leads).where(and(f.status ? eq(leads.status, f.status) : undefined, f.owner ? eq(leads.ownerId, f.owner) : undefined)).orderBy(desc(leads.createdAt));
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Khaleej Careers';
    const ws = wb.addWorksheet('Leads');
    ws.columns = [
      { header: 'Lead ID', key: 'id', width: 38 }, { header: 'Name', key: 'name', width: 24 }, { header: 'Email', key: 'email', width: 30 },
      { header: 'Phone', key: 'phone', width: 16 }, { header: 'Source', key: 'source', width: 14 }, { header: 'Status', key: 'status', width: 12 },
      { header: 'Owner', key: 'owner', width: 28 }, { header: 'Created', key: 'createdAt', width: 20 }, { header: 'Updated', key: 'updatedAt', width: 20 },
    ];
    // Guard against spreadsheet formula injection from user-entered names.
    const safe = (v: unknown) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
    for (const r of rows) ws.addRow(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safe(v)])));
    ws.getRow(1).font = { bold: true };
    await this.audit.log({ actorId: admin.id, action: 'crm.export', entity: 'lead', meta: { filter: f, rows: rows.length }, ip });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  // ----- admin: staff accounts and internal employers -----
  async staffUsers() {
    return this.db.select({ id: users.id, email: users.email, role: users.role, status: users.status, lastLoginAt: users.lastLoginAt,
      leads: sql<number>`(select count(*)::int from leads l where l.owner_id = "users"."id")` })
      .from(users).where(inArray(users.role, ['staff', 'admin'])).orderBy(users.email);
  }

  /** Creates a staff account without a password; the person sets one through "forgot password", which also verifies the email. */
  async createStaff(admin: AuthUser, email: string, role: 'staff' | 'admin', ip: string | null) {
    const e = normEmail(email);
    const [exists] = await this.db.select().from(users).where(eq(users.email, e));
    if (exists) throw conflict('email_in_use');
    const [u] = await this.db.insert(users).values({ email: e, role }).returning({ id: users.id, email: users.email, role: users.role });
    await this.audit.log({ actorId: admin.id, action: 'staff.create', entity: 'user', entityId: u.id, meta: { role }, ip });
    return u;
  }

  async setUserStatus(admin: AuthUser, id: string, status: 'active' | 'locked', ip: string | null) {
    if (id === admin.id) throw new AppError('cannot_lock_self');
    const [u] = await this.db.update(users).set({ status }).where(eq(users.id, id)).returning({ id: users.id });
    if (!u) throw notFound('user_not_found');
    if (status === 'locked') await this.db.execute(sql`update sessions set revoked_at = now() where user_id = ${id} and revoked_at is null`);
    await this.audit.log({ actorId: admin.id, action: `user.${status}`, entity: 'user', entityId: id, ip });
    return u;
  }

  employers() {
    return this.db.select({ id: employers.id, name: employers.name, kind: employers.kind, confidential: employers.confidential, industry: employers.industry,
      members: sql<number>`(select count(*)::int from employer_users m where m.employer_id = "employers"."id")`,
      liveJobs: sql<number>`(select count(*)::int from jobs j where j.employer_id = "employers"."id" and j.status = 'live')` })
      .from(employers).orderBy(employers.name);
  }

  async createEmployer(admin: AuthUser, i: { name: string; confidential?: boolean; industry?: string | null; website?: string | null }) {
    const [e] = await this.db.insert(employers).values({ name: i.name, kind: 'internal', confidential: i.confidential ?? false, industry: i.industry ?? null, website: i.website ?? null }).returning();
    await this.audit.log({ actorId: admin.id, action: 'employer.create', entity: 'employer', entityId: e.id });
    return e;
  }

  async setMember(admin: AuthUser, employerId: string, userId: string, add: boolean) {
    if (add) await this.db.insert(employerUsers).values({ employerId, userId }).onConflictDoNothing();
    else await this.db.delete(employerUsers).where(and(eq(employerUsers.employerId, employerId), eq(employerUsers.userId, userId)));
    await this.audit.log({ actorId: admin.id, action: add ? 'employer.member_add' : 'employer.member_remove', entity: 'employer', entityId: employerId, meta: { userId } });
    return { ok: true };
  }

  myEmployers(u: AuthUser) {
    if (u.role === 'admin') return this.employers();
    return this.db.select({ id: employers.id, name: employers.name, kind: employers.kind, confidential: employers.confidential, industry: employers.industry })
      .from(employers).innerJoin(employerUsers, eq(employerUsers.employerId, employers.id)).where(eq(employerUsers.userId, u.id));
  }

  async auditLog(f: { entity?: string; entityId?: string; actorId?: string }, limit = 200) {
    const { auditLogs } = await import('@kc/db');
    return this.db.select().from(auditLogs).where(and(f.entity ? eq(auditLogs.entity, f.entity) : undefined, f.entityId ? eq(auditLogs.entityId, f.entityId) : undefined, f.actorId ? eq(auditLogs.actorId, f.actorId) : undefined))
      .orderBy(desc(auditLogs.id)).limit(limit);
  }
}
