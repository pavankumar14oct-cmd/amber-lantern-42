import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { consentRecords, resumes, resumeVersions, seekerProfiles, users, type Db } from '@kc/db';
import { AuditService } from '../common/audit.service.js';
import { sha256 } from '../common/crypto.js';
import { AppError, notFound } from '../common/errors.js';
import { OutboxService } from '../common/outbox.service.js';
import { QueueService } from '../common/queue.service.js';
import { DB } from '../common/tokens.js';
import { StorageService } from '../storage/storage.service.js';
import { extractText, MAX_CV_BYTES, MIME, scan, sniff, type DocKind } from '../storage/documents.js';

export type ProfilePatch = Partial<Omit<typeof seekerProfiles.$inferInsert, 'userId' | 'updatedAt'>> & { locale?: 'en' | 'ar' };
export type ConsentKind = 'auto_apply' | 'agency_submission' | 'marketing' | 'ai_processing';

@Injectable()
export class SeekerService implements OnModuleInit {
  constructor(@Inject(DB) private db: Db, private storage: StorageService, private outbox: OutboxService, private queues: QueueService, private audit: AuditService) {}
  onModuleInit() { this.queues.register('resume.process', (d: { resumeId: string }) => this.process(d.resumeId)); }

  async profile(userId: string) {
    const [p] = await this.db.select().from(seekerProfiles).where(eq(seekerProfiles.userId, userId));
    const consents = await this.consents(userId);
    return { ...p, consents };
  }

  async updateProfile(userId: string, patch: ProfilePatch) {
    const { locale, ...rest } = patch;
    // `func` mirrors the first of `funcs`, whichever of the two was sent.
    if (rest.funcs) rest.func = rest.funcs[0] ?? null;
    else if (rest.func !== undefined) rest.funcs = rest.func ? [rest.func] : [];
    if (rest.defaultResumeId) await this.ownResume(userId, rest.defaultResumeId);
    if (locale) await this.db.update(users).set({ locale }).where(eq(users.id, userId));
    if (Object.keys(rest).length) await this.db.update(seekerProfiles).set({ ...rest, updatedAt: new Date() }).where(eq(seekerProfiles.userId, userId));
    return this.profile(userId);
  }

  /** Latest decision per consent kind. Consent is append-only so the history is kept. */
  async consents(userId: string): Promise<Record<string, boolean>> {
    const rows = await this.db.select().from(consentRecords).where(eq(consentRecords.userId, userId)).orderBy(desc(consentRecords.createdAt));
    const out: Record<string, boolean> = {};
    for (const r of rows) if (!(r.kind in out)) out[r.kind] = r.granted;
    return out;
  }
  async hasConsent(userId: string, kind: ConsentKind) { return (await this.consents(userId))[kind] === true; }
  async setConsent(userId: string, kind: ConsentKind, granted: boolean, version: string, ip: string | null) {
    await this.db.insert(consentRecords).values({ userId, kind, granted, version, ip });
    await this.audit.log({ actorId: userId, action: granted ? 'consent.granted' : 'consent.withdrawn', entity: 'consent', entityId: kind, ip });
    return this.consents(userId);
  }

  async upload(userId: string, file: { buffer: Buffer; originalname: string; size: number }) {
    if (!file?.buffer?.length) throw new AppError('file_required');
    if (file.size > MAX_CV_BYTES) throw new AppError('file_too_large', 413);
    const kind = sniff(file.buffer);
    if (!kind) throw new AppError('unsupported_file_type', 415);
    const id = crypto.randomUUID();
    const key = `cv/${userId}/${id}.${kind}`;
    await this.storage.put(key, file.buffer, MIME[kind]);
    const name = file.originalname.replace(/[\\/]/g, '_').slice(0, 200) || `cv.${kind}`;
    await this.db.transaction(async (tx) => {
      await tx.insert(resumes).values({ id, userId, s3Key: key, fileName: name, mimeType: MIME[kind], bytes: file.size, sha256: sha256(file.buffer) });
      const [p] = await tx.select({ d: seekerProfiles.defaultResumeId }).from(seekerProfiles).where(eq(seekerProfiles.userId, userId));
      if (!p?.d) await tx.update(seekerProfiles).set({ defaultResumeId: id }).where(eq(seekerProfiles.userId, userId));
      await this.outbox.add(tx, 'resume.process', { resumeId: id });
    });
    await this.outbox.kick();
    return this.getResume(userId, id);
  }

  /** Worker: malware scan, then text extraction. Infected files are deleted from storage. */
  async process(resumeId: string) {
    const [r] = await this.db.select().from(resumes).where(eq(resumes.id, resumeId));
    if (!r || r.deletedAt) return;
    const buf = await this.storage.get(r.s3Key);
    const status = await scan(buf);
    if (status === 'error') throw new Error('scan failed'); // retried by the queue
    if (status === 'infected') {
      await this.storage.remove(r.s3Key);
      await this.db.update(resumes).set({ scanStatus: 'infected', deletedAt: new Date() }).where(eq(resumes.id, r.id));
      await this.audit.log({ actorId: r.userId, action: 'resume.infected', entity: 'resume', entityId: r.id });
      return;
    }
    const kind = (r.mimeType === MIME.pdf ? 'pdf' : 'docx') as DocKind;
    const text = await extractText(buf, kind).catch(() => null);
    await this.db.update(resumes).set({ scanStatus: status, extractedText: text }).where(eq(resumes.id, r.id));
    if (text) await this.db.insert(resumeVersions).values({ resumeId: r.id, userId: r.userId, kind: 'original', content: { text } });
  }

  async listResumes(userId: string) {
    return this.db.select({ id: resumes.id, fileName: resumes.fileName, bytes: resumes.bytes, scanStatus: resumes.scanStatus, createdAt: resumes.createdAt, hasText: resumes.extractedText })
      .from(resumes).where(and(eq(resumes.userId, userId), isNull(resumes.deletedAt))).orderBy(desc(resumes.createdAt))
      .then((rows) => rows.map((r) => ({ ...r, hasText: !!r.hasText })));
  }

  async getResume(userId: string, id: string) {
    const r = (await this.listResumes(userId)).find((x) => x.id === id);
    if (!r) throw notFound('resume_not_found');
    return r;
  }

  async ownResume(userId: string, id: string) {
    const [r] = await this.db.select().from(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, userId), isNull(resumes.deletedAt)));
    if (!r) throw notFound('resume_not_found');
    return r;
  }

  async downloadUrl(actorId: string, r: { id: string; s3Key: string; fileName: string; scanStatus: string }, ip: string | null) {
    if (r.scanStatus !== 'clean') throw new AppError('file_not_ready', 409);
    await this.audit.log({ actorId, action: 'resume.download', entity: 'resume', entityId: r.id, ip });
    return { url: await this.storage.signedUrl(r.s3Key, r.fileName), expiresInSec: 300 };
  }

  async deleteResume(userId: string, id: string) {
    const r = await this.ownResume(userId, id);
    await this.db.update(resumes).set({ deletedAt: new Date() }).where(eq(resumes.id, id));
    await this.db.update(seekerProfiles).set({ defaultResumeId: null }).where(and(eq(seekerProfiles.userId, userId), eq(seekerProfiles.defaultResumeId, id)));
    await this.storage.remove(r.s3Key);
  }
}
