// Anonymising, quality / scam checks and duplicate detection.
import { createHash } from 'node:crypto';
import type { Job } from './types.ts';
import { GCC } from './normalise.ts';

// ---------- Anonymise ----------
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const PHONE = /(?:\+|00)?(?:971|966|974|965|973|968)?[\s-]?\(?0?\d{1,3}\)?[\s-]?\d{3}[\s-]?\d{3,4}\b/g;
const CONTACT_LINE = /^.*\b(whats ?app|call us|contact (us|me)|send (your )?(cv|resume)|email (your )?(cv|resume)|apply (by|via) (email|whatsapp))\b.*$/gim;

/** Removes contact details so candidates apply through Khaleej Careers, and hides a confidential employer. */
export function anonymise(text: string, opts: { employer?: string; confidential?: boolean } = {}): string {
  const isPhone = (m: string) => m.replace(/\D/g, '').length >= 8;
  const hasContact = (x: string) => { EMAIL.lastIndex = 0; PHONE.lastIndex = 0; return EMAIL.test(x) || [...x.matchAll(PHONE)].some((m) => isPhone(m[0])); };
  // Drop whole sentences that carry an email or phone number, so no "email  or call ." leftovers.
  let s = text
    .replace(CONTACT_LINE, '')
    .split('\n')
    .map((line) => line.split(/(?<=[.!?])\s+/).filter((sen) => !hasContact(sen)).join(' '))
    .join('\n');
  EMAIL.lastIndex = 0; PHONE.lastIndex = 0;
  if (opts.confidential && opts.employer) {
    const name = opts.employer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(`\\b${name}\\b`, 'gi'), 'the company');
  }
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Contact details found in the employer's text. Kept for staff only; never published. */
export interface Contacts { emails: string[]; phones: string[]; lines: string[] }
export function extractContacts(text: string): Contacts {
  const uniq = (a: string[]) => [...new Set(a.map((x) => x.trim()).filter(Boolean))].slice(0, 20);
  EMAIL.lastIndex = 0; PHONE.lastIndex = 0; CONTACT_LINE.lastIndex = 0;
  const emails = uniq((text.match(EMAIL) ?? []).map((e) => e.toLowerCase()));
  const phones = uniq([...text.matchAll(PHONE)].map((m) => m[0]).filter((m) => m.replace(/\D/g, '').length >= 8));
  const lines = uniq(text.match(CONTACT_LINE) ?? []).map((l) => l.slice(0, 300));
  EMAIL.lastIndex = 0; PHONE.lastIndex = 0; CONTACT_LINE.lastIndex = 0;
  return { emails, phones, lines };
}

// ---------- Quality and scam checks ----------
const SCAM: [RegExp, string][] = [
  [/\b(registration|processing|visa|medical|training|security|interview)\s+(fee|charges?|deposit)\b/i, 'asks-for-fee'],
  [/\bpay\b[^.\n]{0,40}\b(to apply|before joining|for (the )?visa)\b/i, 'asks-for-fee'],
  [/\b(send|share|submit)\s+(a\s+)?(copy of\s+)?(your\s+)?(passport|emirates id|bank details|iqama)\b/i, 'asks-for-documents'],
  [/\bearn\s+(aed|sar|\$|usd)?\s?\d[\d,]*\s*(per|a)\s*(day|week)\b.*\b(home|online)\b/i, 'too-good-to-be-true'],
  [/\b(no interview|no experience needed[^.\n]*high salary|guaranteed (job|visa))\b/i, 'too-good-to-be-true'],
  [/\b(crypto|forex|mlm|network marketing|binary option)/i, 'risky-sector'],
];
const PERSONAL_MAIL = /@(gmail|yahoo|hotmail|outlook|live|icloud|aol)\.com/i;

export interface QualityInput {
  title: string; descriptionRaw: string; description: string; country: string | null;
  remote: boolean; postedAt: string; expiresAt: string; salaryMonthlyMax: number | null;
  salaryCurrency: string | null; employer: string; foreign?: boolean;
}

export function assessQuality(j: QualityInput, now = new Date()) {
  const flags: string[] = [];
  let score = 100;
  let hard = false;
  const pen = (flag: string, pts: number, isHard = false) => {
    hard ||= isHard;
    if (flags.includes(flag)) return;
    flags.push(flag); score -= pts;
  };

  for (const [re, flag] of SCAM) if (re.test(j.descriptionRaw) || re.test(j.title)) pen(flag, 60, true);
  if (PERSONAL_MAIL.test(j.descriptionRaw)) pen('personal-email-contact', 25);
  if (!j.title || j.title.length < 4) pen('missing-title', 60, true);
  if (j.title.length > 120) pen('long-title', 10);
  if (j.title === j.title.toUpperCase() && /[A-Z]{6}/.test(j.title)) pen('all-caps-title', 10);
  if (/!{2,}|\burgent(ly)? (hiring|required)\b/i.test(j.title)) pen('spammy-title', 15);
  if (j.description.length < 200) pen('thin-description', 45);
  else if (j.description.length < 500) pen('short-description', 10);
  if (j.foreign && !j.remote) pen('outside-gcc', 100, true);
  else if (!j.country) pen('unknown-location', 45);
  else if (!(GCC as readonly string[]).includes(j.country) && !j.remote) pen('outside-gcc', 100, true);
  if (!j.employer || /^(confidential|n\/a|unknown)$/i.test(j.employer)) pen('unknown-employer', 15);
  const ageDays = (+now - +new Date(j.postedAt)) / 86_400_000;
  if (ageDays > 60) pen('stale', 100, true);
  else if (ageDays > 30) pen('older-than-30-days', 10);
  if (j.salaryMonthlyMax !== null) {
    const cap = j.salaryCurrency === 'KWD' || j.salaryCurrency === 'BHD' || j.salaryCurrency === 'OMR' ? 50_000 : 500_000;
    if (j.salaryMonthlyMax > cap || j.salaryMonthlyMax < 50) pen('implausible-salary', 20);
  }
  score = Math.max(0, score);
  const status: Job['status'] = hard ? 'rejected' : score >= 60 ? 'live' : 'held';
  return { score, flags, status };
}

// ---------- Duplicates ----------
export function normTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, ' ')                         // (Req 1234), [Dubai]
    .replace(/\b(req|job|ref)\s*(id|no|#)?\s*[:#]?\s*[\w-]*\d[\w-]*/g, ' ')
    .replace(/\s[-–|@,]\s.*$/, '')                              // "Title - Dubai, UAE"
    .replace(/\bsr\b\.?/g, 'senior').replace(/\bjr\b\.?/g, 'junior').replace(/\bmgr\b/g, 'manager')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function normEmployer(e: string): string {
  return e.toLowerCase()
    .replace(/\b(llc|l\.l\.c|fze|fzco|fz llc|pjsc|psc|ltd|limited|inc|co|company|group|holding|wll|w\.l\.l|spc|saoc|saog|est|establishment)\b\.?/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function fingerprint(title: string, employer: string, city: string | null, country: string | null): string {
  return createHash('sha1').update(`${normTitle(title)}|${normEmployer(employer)}|${(city ?? country ?? '').toLowerCase()}`).digest('hex').slice(0, 16);
}

/** Similarity of two texts (0..1) using word 3-shingles; used to catch reposted jobs with edited titles. */
export function similarity(a: string, b: string): number {
  const sh = (s: string) => {
    const w = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(Boolean);
    const out = new Set<string>();
    for (let i = 0; i + 2 < w.length; i++) out.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
    return out;
  };
  const A = sh(a), B = sh(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Source priority when the same job is found twice: the employer's own system wins. */
export const SOURCE_RANK: Record<string, number> = {
  greenhouse: 1, lever: 1, smartrecruiters: 1, workday: 1, workable: 1, careerpage: 2, govportal: 3,
};
