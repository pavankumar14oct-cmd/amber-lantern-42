import { setRequestLocale } from 'next-intl/server';
import { api, getMe } from '@/lib/api.server';
import type { Employer } from '@/lib/staff';
import { StaffHead } from '@/components/staff/Head';
import { JobForm } from '@/components/staff/StaffClient';
import { Link } from '@/i18n/navigation';

export const metadata = { title: 'Post a job' };
export default async function Page({ params }: PageProps<'/[locale]/staff/jobs/new'>) {
  const { locale } = await params; setRequestLocale(locale);
  const me = await getMe(); const employers = await api<Employer[]>(me?.role === 'admin' ? '/admin/employers' : '/staff/employers');
  return <>
    <StaffHead title="Post a job" back={['/staff/jobs', 'Jobs']} />
    {employers.length ? <div className="d-card"><JobForm employers={employers} /></div> : <p>You are not assigned to an employer yet. {me?.role === 'admin' ? <Link href="/staff/employers">Add an employer first.</Link> : 'Ask an admin to add you to one.'}</p>}
  </>;
}
