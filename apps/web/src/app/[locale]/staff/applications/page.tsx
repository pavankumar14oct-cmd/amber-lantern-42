import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import { dateFmt } from '@/lib/format';
import { APP_STATUS, pill, type StaffApp } from '@/lib/staff';
import { Pill, StaffHead } from '@/components/staff/Head';

const VIA: Record<string, string> = { agent: 'Job agent', swipe: 'Swipe', manual: 'Candidate', staff: 'Staff' };
export const metadata = { title: 'Applications' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/applications'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const status = typeof sp.status === 'string' ? sp.status : ''; const jobId = typeof sp.jobId === 'string' ? sp.jobId : ''; const queue = sp.queue === 'team' ? 'team' : '';
  const qs = new URLSearchParams(Object.entries({ status, jobId, queue }).filter(([, v]) => v));
  const rows = await api<StaffApp[]>(`/staff/applications?${qs}`);
  return <>
    <StaffHead title="Applications" />
    <nav className="dash-nav" style={{ marginTop: 0 }}>{[['', 'All'], ...Object.entries(APP_STATUS).map(([k, [l]]) => [k, l])].map(([k, l]) => <Link key={k} href={`/staff/applications${k ? `?status=${k}` : ''}`} aria-current={status === k && !queue ? 'page' : undefined}>{l}</Link>)}<Link href="/staff/applications?queue=team" aria-current={queue ? 'page' : undefined}>Team to apply</Link></nav>
    {queue && <p className="small">Candidates who swiped right or applied on jobs from other sites. Send their CV to the employer (contacts are on the job page), then mark the application as Viewed.</p>}
    {jobId && <p className="small">Showing one job. <Link href="/staff/applications">Show all</Link></p>}
    <div className="tbl-wrap" style={{ marginTop: 14 }}><table className="tbl"><thead><tr><th>Candidate</th><th>Job</th><th>Via</th><th>Status</th><th>Applied</th></tr></thead><tbody>
      {rows.map((a) => <tr key={a.id}>
        <td><Link href={`/staff/applications/${a.id}`}><b>{a.applicant.name || a.applicant.email}</b></Link>{a.applicant.headline && <><br /><small className="muted">{a.applicant.headline}</small></>}</td>
        <td>{a.job.title}<br /><small className="muted">{a.job.employer}</small>{a.job.origin === 'ingested' && <><br /><Link className="small" href={`/staff/jobs/${encodeURIComponent(a.job.id)}`}>Scraped job · contacts</Link></>}</td><td>{VIA[a.via] ?? a.via}</td>
        <td><Pill v={pill(APP_STATUS, a.status)} /></td><td>{dateFmt(a.createdAt, locale)}</td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="muted">No applications here.</td></tr>}
    </tbody></table></div>
  </>;
}
