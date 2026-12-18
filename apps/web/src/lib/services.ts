import SV_JSON from './services.json';

export interface Service { id: string; n: string; sub: string; card: string; price: number; body: string[]; inc: string[]; proc: [string, string][]; best: string; lead?: boolean; icon: string }
export const SERVICES = SV_JSON as unknown as Service[];
/** Service page slug -> commerce plan code. */
export const PLAN_OF: Record<string, string> = {
  'resume-writing': 'resume_writing', 'linkedin-optimization': 'linkedin_optimization', 'interview-preparation': 'interview_prep',
  'career-navigator': 'career_navigator', 'leadership-aid': 'leadership_aid',
};
export const DAYS = ['5 working days', '5 working days', '1 to 2 weeks', '3 to 6 months', 'Programme, 3 months'];
export interface Plan { code: string; nameEn: string; nameAr: string; priceMinor: number; currency: string; active: boolean; sort: number; grants?: { kind: string; quota?: number; days?: number }[] }
/** Price shown on the site: the live plan price when the API has it, else the design's figure. */
export function priceOf(s: Service, plans: Plan[] | null): { minor: number; currency: string } {
  const p = plans?.find((x) => x.code === PLAN_OF[s.id]);
  return p ? { minor: p.priceMinor, currency: p.currency } : { minor: s.price * 100, currency: 'USD' };
}
