import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import ExcelJS from 'exceljs';
import { agencyContacts, resumes, seekerProfiles, submissionCampaigns, submissionLogs, suppressionList, type Db } from '@kc/db';
import { config } from '../config.js';
import { AuditService } from '../common/audit.service.js';
import { hmac, normEmail, safeEqualHex } from '../common/crypto.js';
import { AppError, forbidden, notFound } from '../common/errors.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';
import { EntitlementsService } from '../commerce/entitlements.service.js';
import { EmailService } from '../email/email.service.js';
import { agencySubmissionEmail } from '../email/templates.js';
import { SeekerService } from '../seeker/seeker.service.js';
import { StorageService } from '../storage/storage.service.js';

const EMAIL_RE = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i;
const CV_LINK_TTL_SEC = 7 * 86400; // S3 presigned maximum
const apiBase = () => process.env.API_PUBLIC_URL ?? '';

/**
 * Agency CV submissions (HLD s05): client-supplied agency list, consent + paid check, suppression list,
 * rate-limited email, a submission key per campaign/recipient, unsubscribe and SES bounce/complaint handling.
 */
@Injectable()
export class AgencyService implements OnModuleInit {
  private log = new Logger('Agency');
  constructor(@Inject(DB) private db: Db, private queues: QueueService, private ents: EntitlementsService, private seeker: SeekerService,
    private email: EmailService, private storage: StorageService, private audit: AuditService) {}

  onModuleInit() {
    this.queues.register('agency.send', (d: { logId: string }) => this.send(d.logId), {
      concurrency: 2, limiter: { max: config().AGENCY_SEND_PER_MINUTE, duration: 60_000 },
      defaults: { attempts: 5, backoff: { type: 'exponential', delay: 60_000 } },
    });
  }

  // ---------- admin: client agency list ----------
  async importContacts(adminId: string, file: { buffer: Buffer; originalname: string }, ip: string | null) {
    if (!file?.buffer?.length) throw new AppError('file_required');
    const rows: string[][] = [];
    if (/\.xlsx$/i.test(file.originalname)) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(file.buffer as never);
      wb.worksheets[0]?.eachRow((r) => rows.push((r.values as unknown[]).slice(1).map((v) => String((v as { text?: string })?.text ?? v ?? '').trim())));
    } else if (/\.csv$/i.test(file.originalname)) {
      for (const line of file.buffer.toString('utf8').replace(/^﻿/, '').split(/\r?\n/)) if (line.trim()) rows.push(parseCsvLine(line));
    } else throw new AppError('unsupported_file_type');
    const head = (rows.shift() ?? []).map((h) => h.toLowerCase());
    const col = (n: string) => head.findIndex((h) => h.includes(n));
    const [ai, li, ei] = [col('agency'), col('location'), col('email')];
    if (ai < 0 || li < 0 || ei < 0) throw new AppError('columns_required', 400, { expected: ['agency', 'location', 'email'] });
    let ok = 0; const invalid: number[] = [];
    const seen = new Set<string>();
    const values: { agency: string; location: string; email: string }[] = [];
    rows.forEach((r, i) => {
      const email = normEmail(r[ei] ?? ''); const agency = (r[ai] ?? '').slice(0, 200); const location = (r[li] ?? '').slice(0, 100);
      if (!EMAIL_RE.test(email) || !agency || !location) { invalid.push(i + 2); return; }
      if (seen.has(email)) return;
      seen.add(email); values.push({ agency, location, email }); ok++;
    });
    for (let i = 0; i < values.length; i += 500) {
      await this.db.insert(agencyContacts).values(values.slice(i, i + 500))
        .onConflictDoUpdate({ target: agencyContacts.email, set: { agency: sql`excluded.agency`, location: sql`excluded.location` } });
    }
    await this.audit.log({ actorId: adminId, action: 'agency.import', entity: 'agency_contacts', meta: { file: file.originalname, rows: ok, invalid: invalid.length }, ip });
    return { imported: ok, invalidRows: invalid.slice(0, 100), invalidCount: invalid.length };
  }

  listContacts(location?: string) {
    return this.db.select({ c: agencyContacts, suppressed: sql<boolean>`EXISTS (SELECT 1 FROM suppression_list s WHERE s.email = ${agencyContacts.email})` })
      .from(agencyContacts).where(location ? eq(agencyContacts.location, location) : undefined).orderBy(asc(agencyContacts.location), asc(agencyContacts.agency)).limit(2000)
      .then((r) => r.map((x) => ({ ...x.c, suppressed: x.suppressed })));
  }

  async setApproved(adminId: string, id: string, approved: boolean, ip: string | null) {
    const [c] = await this.db.update(agencyContacts).set({ approved }).where(eq(agencyContacts.id, id)).returning();
    if (!c) throw notFound('contact_not_found');
    await this.audit.log({ actorId: adminId, action: approved ? 'agency.approve' : 'agency.disapprove', entity: 'agency_contact', entityId: id, ip });
    return c;
  }

  /** Locations a seeker can choose, with how many agencies would receive the CV. Agency names and emails are not shown to seekers. */
  async locations() {
    const r = await this.db.execute<{ location: string; agencies: number }>(sql`
      SELECT location, count(*)::int agencies FROM agency_contacts c
      WHERE approved AND NOT EXISTS (SELECT 1 FROM suppression_list s WHERE s.email = c.email) GROUP BY location ORDER BY location`);
    return r.rows;
  }

  // ---------- seeker: campaigns ----------
  async createCampaign(userId: string, i: { resumeId: string; locations: string[] }) {
    if (!(await this.seeker.hasConsent(userId, 'agency_submission'))) throw forbidden('consent_required:agency_submission');
    const ent = (await this.ents.find(userId, 'career_navigator')) ?? (await this.ents.find(userId, 'leadership_aid'));
    if (!ent) throw forbidden('entitlement_required:career_navigator');
    const [cv] = await this.db.select().from(resumes).where(and(eq(resumes.id, i.resumeId), eq(resumes.userId, userId), isNull(resumes.deletedAt)));
    if (!cv) throw notFound('resume_not_found');
    if (cv.scanStatus !== 'clean') throw new AppError('resume_not_ready', 409);
    const locations = [...new Set(i.locations)];
    const valid = new Set((await this.locations()).map((l) => l.location));
    const bad = locations.filter((l) => !valid.has(l));
    if (!locations.length || bad.length) throw new AppError('invalid_locations', 400, { invalid: bad });

    const campaignId = await this.db.transaction(async (tx) => {
      // One distribution per purchased service (open decision: the client may allow repeats).
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${ent.id}))`);
      const [dup] = await tx.select({ id: submissionCampaigns.id }).from(submissionCampaigns).where(eq(submissionCampaigns.entitlementId, ent.id));
      if (dup) throw new AppError('campaign_already_used', 409, { campaignId: dup.id });
      const [c] = await tx.insert(submissionCampaigns).values({ userId, entitlementId: ent.id, resumeId: cv.id, locations, status: 'sending' }).returning();
      await tx.execute(sql`
        INSERT INTO submission_logs (campaign_id, agency_contact_id, submission_key, status)
        SELECT ${c.id}, a.id, ${c.id} || ':' || a.id,
               (CASE WHEN EXISTS (SELECT 1 FROM suppression_list s WHERE s.email = a.email) THEN 'suppressed' ELSE 'queued' END)::submission_status
        FROM agency_contacts a WHERE a.approved AND a.location IN (SELECT jsonb_array_elements_text(${JSON.stringify(locations)}::jsonb))
        ON CONFLICT (submission_key) DO NOTHING`);
      return c.id;
    });
    await this.audit.log({ actorId: userId, action: 'agency.campaign', entity: 'submission_campaign', entityId: campaignId, meta: { locations } });
    const logs = await this.db.select({ id: submissionLogs.id }).from(submissionLogs).where(and(eq(submissionLogs.campaignId, campaignId), eq(submissionLogs.status, 'queued')));
    for (const l of logs) await this.queues.enqueue('agency.send', { logId: l.id }, { jobId: `sub-${l.id}` });
    await this.refreshStatus(campaignId);
    return this.campaign(userId, campaignId);
  }

  async campaign(userId: string, id: string) {
    const [c] = await this.db.select().from(submissionCampaigns).where(and(eq(submissionCampaigns.id, id), eq(submissionCampaigns.userId, userId)));
    if (!c) throw notFound('campaign_not_found');
    const counts = await this.db.execute<{ status: string; n: number }>(sql`SELECT status, count(*)::int n FROM submission_logs WHERE campaign_id = ${id} GROUP BY status`);
    const { entitlementId: _e, ...rest } = c;
    return { ...rest, counts: Object.fromEntries(counts.rows.map((r) => [r.status, r.n])) };
  }

  async campaigns(userId: string) {
    const rows = await this.db.select({ id: submissionCampaigns.id }).from(submissionCampaigns).where(eq(submissionCampaigns.userId, userId)).orderBy(sql`${submissionCampaigns.createdAt} desc`);
    return Promise.all(rows.map((r) => this.campaign(userId, r.id)));
  }

  private async refreshStatus(campaignId: string) {
    await this.db.execute(sql`UPDATE submission_campaigns SET status = 'completed'
      WHERE id = ${campaignId} AND NOT EXISTS (SELECT 1 FROM submission_logs WHERE campaign_id = ${campaignId} AND status = 'queued')`);
  }

  // ---------- worker ----------
  /** Send one introduction. Claims the row first (queued -> sent) so a retry after a successful send can never email twice. */
  async send(logId: string) {
    const [row] = await this.db.select({ l: submissionLogs, c: agencyContacts, k: submissionCampaigns }).from(submissionLogs)
      .innerJoin(agencyContacts, eq(agencyContacts.id, submissionLogs.agencyContactId))
      .innerJoin(submissionCampaigns, eq(submissionCampaigns.id, submissionLogs.campaignId)).where(eq(submissionLogs.id, logId));
    if (!row || row.l.status !== 'queued') return;
    const mark = (status: typeof submissionLogs.$inferSelect['status'], error?: string) =>
      this.db.update(submissionLogs).set({ status, error: error ?? null, updatedAt: new Date() }).where(eq(submissionLogs.id, logId));
    if (!(await this.seeker.hasConsent(row.k.userId, 'agency_submission'))) { await mark('failed', 'consent_withdrawn'); return this.refreshStatus(row.k.id); }
    const [sup] = await this.db.select().from(suppressionList).where(eq(suppressionList.email, row.c.email));
    if (sup || !row.c.approved) { await mark('suppressed', sup?.reason ?? 'not_approved'); return this.refreshStatus(row.k.id); }
    const [cv] = await this.db.select().from(resumes).where(eq(resumes.id, row.k.resumeId));
    if (!cv || cv.deletedAt) { await mark('failed', 'resume_deleted'); return this.refreshStatus(row.k.id); }

    const claimed = await this.db.update(submissionLogs).set({ status: 'sent', updatedAt: new Date() })
      .where(and(eq(submissionLogs.id, logId), eq(submissionLogs.status, 'queued'))).returning({ id: submissionLogs.id });
    if (!claimed.length) return;
    try {
      const [p] = await this.db.select().from(seekerProfiles).where(eq(seekerProfiles.userId, row.k.userId));
      const unsub = this.unsubscribeUrl(row.c.email);
      const m = agencySubmissionEmail({
        seekerName: p?.fullName ?? 'A candidate', headline: p?.headline ?? 'experienced professional', years: String(p?.yearsExperience ?? 'several'),
        locations: row.k.locations.join(', '), agency: row.c.agency, unsubscribeUrl: unsub,
        cvUrl: await this.storage.signedUrl(cv.s3Key, cv.fileName, CV_LINK_TTL_SEC),
      });
      const r = await this.email.provider.send({ to: row.c.email, ...m, headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }, tags: { template: 'agency_submission' } });
      await this.db.update(submissionLogs).set({ providerMessageId: r.messageId, updatedAt: new Date() }).where(eq(submissionLogs.id, logId));
    } catch (e) {
      await mark('queued', (e as Error).message.slice(0, 300)); // release the claim; the queue retries with backoff
      throw e;
    } finally { await this.refreshStatus(row.k.id); }
  }

  // ---------- unsubscribe and delivery feedback ----------
  unsubscribeUrl(email: string) {
    const e = normEmail(email);
    return `${apiBase()}/agency/unsubscribe?e=${encodeURIComponent(e)}&t=${hmac(config().SESSION_SECRET, `unsub:${e}`)}`;
  }

  async unsubscribe(email: string, token: string) {
    const e = normEmail(email ?? '');
    if (!token || !safeEqualHex(hmac(config().SESSION_SECRET, `unsub:${e}`), token)) throw forbidden('invalid_unsubscribe_link');
    await this.suppress(e, 'unsubscribe');
  }

  async suppress(email: string, reason: string) {
    const e = normEmail(email);
    await this.db.insert(suppressionList).values({ email: e, reason }).onConflictDoNothing();
    await this.db.execute(sql`UPDATE submission_logs l SET status = 'suppressed', error = ${reason}, updated_at = now()
      FROM agency_contacts a WHERE a.id = l.agency_contact_id AND a.email = ${e} AND l.status = 'queued'`);
  }

  /** Amazon SNS -> SES event notifications (Delivery, Bounce, Complaint). */
  async sesWebhook(token: string | undefined, raw: unknown) {
    const expected = config().SES_WEBHOOK_TOKEN;
    if (!expected || !token || token.length !== expected.length || !safeEqualHex(Buffer.from(token).toString('hex'), Buffer.from(expected).toString('hex'))) throw forbidden('invalid_token');
    const msg = (typeof raw === 'string' ? JSON.parse(raw) : raw) as { Type?: string; SubscribeURL?: string; Message?: string };
    if (msg.Type === 'SubscriptionConfirmation' && msg.SubscribeURL) {
      const u = new URL(msg.SubscribeURL);
      if (u.protocol === 'https:' && /^sns\.[a-z0-9-]+\.amazonaws\.com$/.test(u.hostname)) await fetch(u);
      return { confirmed: true };
    }
    if (msg.Type !== 'Notification' || !msg.Message) return { ignored: true };
    const n = JSON.parse(msg.Message) as { notificationType?: string; eventType?: string; mail?: { messageId?: string };
      bounce?: { bounceType?: string; bouncedRecipients?: { emailAddress: string }[] }; complaint?: { complainedRecipients?: { emailAddress: string }[] } };
    const type = n.eventType ?? n.notificationType;
    const id = n.mail?.messageId;
    const status = type === 'Delivery' ? 'delivered' : type === 'Bounce' ? 'bounced' : type === 'Complaint' ? 'complained' : null;
    if (!status) return { ignored: true };
    if (id) await this.db.update(submissionLogs).set({ status, updatedAt: new Date() }).where(and(eq(submissionLogs.providerMessageId, id), inArray(submissionLogs.status, ['sent', 'delivered'])));
    if (type === 'Bounce' && n.bounce?.bounceType === 'Permanent') for (const r of n.bounce.bouncedRecipients ?? []) await this.suppress(r.emailAddress, 'bounce');
    if (type === 'Complaint') for (const r of n.complaint?.complainedRecipients ?? []) await this.suppress(r.emailAddress, 'complaint');
    this.log.log(`ses ${type} ${id ?? ''}`);
    return { ok: true };
  }
}

/** Minimal RFC 4180 line parser (quoted fields, doubled quotes). */
export function parseCsvLine(line: string): string[] {
  const out: string[] = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
