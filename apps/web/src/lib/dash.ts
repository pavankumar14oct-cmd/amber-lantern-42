export interface Profile { userId: string; fullName: string; phone: string | null; headline: string | null; yearsExperience: number | null; level: string | null; func: string | null; funcs: string[]; industry: string | null; currentCity: string | null; currentCountry: string | null; targetCountries: string[]; noticePeriod: string | null; linkedinUrl: string | null; defaultResumeId: string | null; consents: Record<string, boolean> }
export interface App { id: string; status: string; via: string; createdAt: string; updatedAt: string; job: { id: string; title: string; employer: string; city: string | null; country: string | null } }
export interface Ent { id: string; kind: string; status: string; quotaTotal: number | null; quotaUsed: number; expiresAt: string | null }
export const STAGES = ['applied', 'viewed', 'shortlisted', 'interview'];
export const STAGE_LABEL: Record<string, string> = { applied: 'Applied', viewed: 'Viewed', shortlisted: 'Shortlisted', interview: 'Interview', offer: 'Offer', hired: 'Hired', rejected: 'Not selected', withdrawn: 'Withdrawn' };
export const ENT_LABEL: Record<string, string> = { resume_writing: 'Resume Writing', linkedin_optimization: 'LinkedIn Optimization', interview_prep: 'Interview Preparation', career_navigator: 'Career Navigator', leadership_aid: 'Leadership Aid', ai_cv_tailoring: 'AI CV tailoring credits' };

export function strength(p: Profile, hasCv: boolean) {
  const checks: [boolean, string][] = [[hasCv, 'Upload your CV'], [!!p.headline, 'Add a headline'], [p.yearsExperience != null, 'Add your years of experience'], [!!p.level, 'Choose your level'], [p.funcs.length > 0, 'Choose your job areas'], [p.targetCountries.length > 0, 'Choose target countries'], [!!p.noticePeriod, 'Add your notice period'], [!!p.phone, 'Add a phone number']];
  const todo = checks.filter(([ok]) => !ok).map(([, label]) => label);
  return { todo, pct: Math.round((checks.filter(([ok]) => ok).length / checks.length) * 100), next: checks.find(([ok]) => !ok)?.[1] };
}

export interface Resume { id: string; fileName: string; bytes: number; scanStatus: 'pending' | 'clean' | 'infected' | 'error'; createdAt: string; hasText: boolean }
export const FUNCS = ['Human Resources', 'Finance', 'Strategy', 'Marketing', 'Operations', 'Technology', 'Supply Chain', 'Engineering', 'Healthcare', 'Sales & Service', 'General Management'];
export const NOTICE: [string, string][] = [['immediately', 'Immediately'], ['1_month', '1 month'], ['2_months', '2 months'], ['3_months', '3 months'], ['more', 'More than 3 months']];
