import { setRequestLocale } from 'next-intl/server';
import { api, publicApi } from '@/lib/api.server';
import type { App, Ent, Profile, Resume } from '@/lib/dash';
import type { PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { getOffers } from '@/lib/offers.server';
import { AiTools } from '@/components/dash/AiTools';

export const metadata = { title: 'AI CV tools' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/dashboard/cv-tools'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const { job } = await searchParams;
  const [p, cvs, apps, ents, history, offers] = await Promise.all([api<Profile>('/me/profile'), api<Resume[]>('/me/resumes'), api<App[]>('/me/applications'), api<Ent[]>('/me/entitlements'), api<any[]>('/me/ai/requests'), getOffers()]);
  const jobs = apps.map((a) => ({ id: a.job.id, title: a.job.title, employer: a.job.employer }));
  if (typeof job === 'string' && !jobs.some((j) => j.id === job)) { const j = await publicApi<PublicJob>(`/jobs/${encodeURIComponent(job)}`); if (j) jobs.unshift({ id: j.id, title: j.title, employer: j.employer }); }
  const credits = ents.filter((e) => e.kind === 'ai_cv_tailoring' && e.status === 'active' && (!e.expiresAt || new Date(e.expiresAt) > new Date())).reduce((n, e) => n + (e.quotaTotal ?? 0) - e.quotaUsed, 0);
  return <>
    <section className="wrap">
      <AiTools resumes={cvs} jobs={jobs} initialJob={typeof job === 'string' ? job : undefined} history={history} credits={credits} consent={!!p.consents.ai_processing} offers={offers} />
    </section>
  </>;
}
