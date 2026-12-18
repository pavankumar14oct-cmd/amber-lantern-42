import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import { COUNTRY_LABEL, dateFmt } from '@/lib/format';
import { JOB_STATUS, pill, rewriteState, type StaffJob } from '@/lib/staff';
import { Pill, StaffHead } from '@/components/staff/Head';
import { HeldReview } from '@/components/staff/StaffClient';

export const metadata = { title: 'Jobs' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/jobs'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const status = typeof sp.status === 'string' ? sp.status : ''; const q = typeof sp.q === 'string' ? sp.q : ''; const origin = sp.origin === 'ingested' ? 'ingested' : 'internal';
  const qs = new URLSearchParams(Object.entries({ status, q, origin }).filter(([, v]) => v));
  const [jobs, held] = await Promise.all([api<StaffJob[]>(`/staff/jobs?${qs}`), api<StaffJob[]>('/staff/jobs-held')]);
  return <>
    <StaffHead title="Jobs"><Link className="btn btn-g btn-sm" href="/staff/jobs/new">Post a job</Link></StaffHead>
    {held.length > 0 && <div className="d-card" id="held" style={{ marginBottom: 18 }}><div className="d-h"><h2>Held for review ({held.length})</h2></div>
      <p className="small muted">Scraped jobs the quality checks were unsure about. Publish them or reject them.</p>
      <div className="tbl-wrap"><table className="tbl"><tbody>{held.map((j) => <tr key={j.id}>
        <td><Link href={`/staff/jobs/${encodeURIComponent(j.id)}`}><b>{j.title}</b></Link><br /><small className="muted">{j.displayEmployer} · {[j.city, j.country && COUNTRY_LABEL[j.country]].filter(Boolean).join(', ')}</small>{j.url && <><br /><a className="small" href={j.url} target="_blank" rel="noopener noreferrer">Source</a></>}</td>
        <td><small>{j.qualityFlags.join(', ') || '–'}</small><br /><small className="muted">Score {j.qualityScore ?? '–'}</small></td>
        <td style={{ whiteSpace: 'nowrap' }}><HeldReview id={j.id} /></td></tr>)}</tbody></table></div>
    </div>}
    <form className="toolbar" action="/staff/jobs">
      <div className="fld"><label htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} /></div>
      <div className="fld"><label htmlFor="st">Status</label><select id="st" name="status" defaultValue={status}><option value="">All</option>{['draft', 'live', 'closed', 'expired'].map((s) => <option key={s} value={s}>{JOB_STATUS[s][0]}</option>)}</select></div>
      <div className="fld"><label htmlFor="or">Source</label><select id="or" name="origin" defaultValue={origin}><option value="internal">Posted by us</option><option value="ingested">Scraped</option></select></div>
      <button className="btn btn-g btn-sm">Filter</button>
    </form>
    <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Job</th><th>Location</th><th>Status</th><th>Closes</th><th></th></tr></thead><tbody>
      {jobs.map((j) => <tr key={j.id}>
        <td><Link href={`/staff/jobs/${encodeURIComponent(j.id)}`}><b>{j.title}</b></Link><br /><small className="muted">{j.displayEmployer}{j.displayEmployer !== j.employer ? ` (${j.employer})` : ''}</small>{j.origin === 'ingested' && <><br /><Pill v={rewriteState(j)} /></>}</td>
        <td>{[j.city, j.country && COUNTRY_LABEL[j.country]].filter(Boolean).join(', ')}{j.remote ? ' · Remote' : ''}</td>
        <td><Pill v={pill(JOB_STATUS, j.status)} /></td><td>{dateFmt(j.expiresAt, locale)}</td>
        <td><Link className="small" href={`/staff/applications?jobId=${encodeURIComponent(j.id)}`}>Applicants</Link></td></tr>)}
      {!jobs.length && <tr><td colSpan={5} className="muted">No jobs yet.</td></tr>}
    </tbody></table></div>
  </>;
}
