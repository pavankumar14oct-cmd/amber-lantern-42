// Placeholder catalogue from the approved design (USD prices shown there). Prices, quotas and durations need client approval (HLD s13).
export const PLAN_SEED = [
  { code: 'resume_writing', nameEn: 'Resume Writing', nameAr: 'كتابة السيرة الذاتية', priceMinor: 19900, currency: 'USD', sort: 1,
    grants: [{ kind: 'resume_writing' }, { kind: 'ai_cv_tailoring', quota: 5, days: 90 }] },
  { code: 'linkedin_optimization', nameEn: 'LinkedIn Optimization', nameAr: 'تحسين ملف لينكدإن', priceMinor: 18900, currency: 'USD', sort: 2,
    grants: [{ kind: 'linkedin_optimization' }] },
  { code: 'interview_prep', nameEn: 'Interview Preparation', nameAr: 'التحضير للمقابلات', priceMinor: 11900, currency: 'USD', sort: 3,
    grants: [{ kind: 'interview_prep' }] },
  { code: 'career_navigator', nameEn: 'Career Navigator', nameAr: 'المرشد المهني', priceMinor: 23900, currency: 'USD', sort: 4,
    grants: [{ kind: 'career_navigator', days: 180 }, { kind: 'ai_cv_tailoring', quota: 10, days: 180 }] },
  { code: 'leadership_aid', nameEn: 'Leadership Aid', nameAr: 'دعم القيادات', priceMinor: 122900, currency: 'USD', sort: 5,
    grants: [{ kind: 'leadership_aid', days: 90 }, { kind: 'career_navigator', days: 90 }, { kind: 'resume_writing' }, { kind: 'linkedin_optimization' }, { kind: 'ai_cv_tailoring', quota: 25, days: 90 }] },
  { code: 'ai_cv_pack', nameEn: 'AI CV Tailoring (10 uses)', nameAr: 'تخصيص السيرة بالذكاء الاصطناعي (10 مرات)', priceMinor: 2900, currency: 'USD', sort: 6,
    grants: [{ kind: 'ai_cv_tailoring', quota: 10, days: 90 }] },
] as const;
