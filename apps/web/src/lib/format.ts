export const LEVELS = ['entry', 'mid', 'senior', 'leadership'] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_LABEL: Record<string, string> = { entry: 'Entry level', mid: 'Mid level', senior: 'Senior', leadership: 'Leadership' };
export const LEVEL_YEARS: Record<string, string> = { entry: '0 to 3 years', mid: '3 to 8 years', senior: '8 to 15 years', leadership: '15+ years' };
export const COUNTRIES = ['AE', 'SA', 'QA', 'OM', 'BH', 'KW'] as const;
export const COUNTRY_LABEL: Record<string, string> = { AE: 'UAE', SA: 'Saudi Arabia', QA: 'Qatar', OM: 'Oman', BH: 'Bahrain', KW: 'Kuwait' };
export const TYPE_LABEL: Record<string, string> = { 'full-time': 'Full-time', 'part-time': 'Part-time', contract: 'Contract', internship: 'Internship', temporary: 'Temporary' };

export interface PublicJob {
  id: string; title: string; titleAr: string | null; employer: string; city: string | null; country: string | null; remote: boolean;
  level: string | null; func: string | null; industry: string | null; employmentType: string | null;
  salaryMonthlyMin: number | null; salaryMonthlyMax: number | null; salaryCurrency: string | null;
  postedAt: string; expiresAt: string | null; origin: string; sourceUrl: string | null; description?: string; descriptionAr?: string | null;
}

export const isConfidential = (j: { employer: string }) => /^confidential/i.test(j.employer);
export function band(j: PublicJob): string | null {
  if (!j.salaryMonthlyMin && !j.salaryMonthlyMax) return null;
  const f = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
  const cur = j.salaryCurrency ?? '';
  if (j.salaryMonthlyMin && j.salaryMonthlyMax) return `${cur} ${f(j.salaryMonthlyMin)}–${f(j.salaryMonthlyMax)}`;
  return `${cur} ${f((j.salaryMonthlyMin ?? j.salaryMonthlyMax)!)}`;
}
export function place(j: Pick<PublicJob, 'city' | 'country'>) {
  const c = j.country ? COUNTRY_LABEL[j.country] ?? j.country : '';
  return [j.city, c].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ');
}
export function agoDays(iso: string): number { return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000)); }
export function ago(iso: string): string { const d = agoDays(iso); return d === 0 ? 'Posted today' : d === 1 ? 'Yesterday' : `${d} days ago`; }
export const money = (minor: number, currency: string, locale = 'en') =>
  new Intl.NumberFormat(locale === 'ar' ? 'ar-AE' : 'en-US', { style: 'currency', currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);
export function initials(name: string) {
  const w = name.split(/\s+/).filter((x) => /^[A-Z]/.test(x));
  if (w.length >= 2) return w.slice(0, 2).map((x) => x[0]).join('');
  return (w[0] ?? name).slice(0, 2).toUpperCase();
}
const COL = ['#1F2457', '#3B2433', '#4A5280', '#8C7466', '#2E3252', '#5A4458', '#36406E', '#6E5E57'];
export const colorOf = (s: string) => COL[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COL.length];
export const dateFmt = (iso: string | null | undefined, locale = 'en') => (iso ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' }).format(new Date(iso)) : '');
