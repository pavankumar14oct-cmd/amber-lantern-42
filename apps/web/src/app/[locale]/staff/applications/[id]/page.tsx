import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api.server';
import { dateFmt } from '@/lib/format';
import { APP_STATUS, pill, type StaffApp } from '@/lib/staff';
import { Pill, StaffHead } from '@/components/staff/Head';
import { AppTransition, CvButton } from '@/components/staff/StaffClient';

export const metadata = { title: 'Application' };
interface Detail { id: string; userId: string; jobId: string; resumeId: string | null; via: string; status: string; note: string | null; createdAt: string; history: { id: number; fromStatus: string | null; toStatus: string; note: string | null; createdAt: string }[] }
export default async function Page({ params }: PageProps<'/[locale]/staff/applications/[id]'>) {
  const { locale, id } = await params; setRequestLocale(locale);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const a = await api<Detail>(`/staff/applications/${id}`).catch((e) => { if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound(); throw e; });
  const row = (await api<StaffApp[]>(`/staff/applications?jobId=${encodeURIComponent(a.jobId)}`)).find((x) => x.id === a.id);
  const lead = await api<{ items: { id: string }[] }>(`/crm/leads?q=${encodeURIComponent(row?.applicant.email ?? '')}`).then((r) => r.items[0]?.id).catch(() => undefined);
  return <>
    <StaffHead title={row?.applicant.name || row?.applicant.email || 'Application'} back={['/staff/applications', 'Applications']}><Pill v={pill(APP_STATUS, a.status)} /></StaffHead>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 18 }}>
      <div className="stack">
        <div className="d-card"><div className="d-h"><h2>{row?.job.title}</h2></div>
          <dl className="kv"><dt>Employer</dt><dd>{row?.job.employer}</dd><dt>Applied</dt><dd>{dateFmt(a.createdAt, locale)} · {a.via === 'agent' ? 'by job agent' : a.via === 'swipe' ? 'by the candidate (swipe)' : 'by the candidate'}</dd>
            {a.note && <><dt>Candidate note</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{a.note}</dd></>}</dl>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            {a.resumeId && <CvButton appId={a.id} />}
            <Link className="btn btn-o btn-sm" href={`/jobs/${encodeURIComponent(a.jobId)}`}>View job</Link>
            <Link className="btn btn-o btn-sm" href={`/staff/applications?jobId=${encodeURIComponent(a.jobId)}`}>All applicants for this job</Link>
            {lead && <Link className="btn btn-o btn-sm" href={`/staff/leads/${lead}`}>Open lead</Link>}
          </div>
        </div>
        <div className="d-card"><div className="d-h"><h2>History</h2></div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>{a.history.map((h) => <li key={h.id}><small className="muted">{dateFmt(h.createdAt, locale)}</small> · {APP_STATUS[h.toStatus]?.[0] ?? h.toStatus}{h.note && <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{h.note}</div>}</li>)}</ul>
        </div>
      </div>
      <aside className="d-card" style={{ alignSelf: 'start' }}><div className="d-h"><h2>Update status</h2></div><AppTransition id={a.id} status={a.status} /></aside>
    </div>
  </>;
}
