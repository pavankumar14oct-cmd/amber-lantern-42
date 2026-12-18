import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import type { Profile, Resume } from '@/lib/dash';
import { makeT } from '@/lib/t';
import { CvManager, ProfileForm } from '@/components/dash/DashClient';

export const metadata = { title: 'Profile & CVs' };
export default async function Page({ params }: PageProps<'/[locale]/dashboard/profile'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const [p, cvs] = await Promise.all([api<Profile>('/me/profile'), api<Resume[]>('/me/resumes')]);
  return <>
    <section className="wrap d-g">
      <div className="d-main"><div className="d-card"><div className="d-h"><h2>{t('Your profile')}</h2></div><ProfileForm p={p} /></div></div>
      <aside className="d-side"><div className="d-card"><div className="d-h"><h2>{t('Your CVs')}</h2></div><CvManager initial={cvs} defaultId={p.defaultResumeId} /></div></aside>
    </section>
  </>;
}
