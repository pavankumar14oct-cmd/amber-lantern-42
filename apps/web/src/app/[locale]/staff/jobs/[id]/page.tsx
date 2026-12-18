import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api.server';
import { COUNTRY_LABEL, dateFmt } from '@/lib/format';
import { JOB_STATUS, pill, rewriteState, type StaffJob } from '@/lib/staff';
import { Pill, StaffHead } from '@/components/staff/Head';
import { HeldReview, JobForm } from '@/components/staff/StaffClient';

export const metadata = { title: 'Job' };

const REWRITE_REASON: Record<string, string> = {
  contact_details: 'the rewrite still contained contact details',
  new_numbers: 'the rewrite added numbers that are not in the original',
  names_confidential_employer: 'the rewrite named a confidential employer',
  too_short: 'the rewrite left out too much of the original',
};
const reason = (e: string) => {
  const key = Object.keys(REWRITE_REASON).find((k) => e.includes(k));
  return key ? `Rejected because ${REWRITE_REASON[key]}. The original text is shown on the site, and it will be tried again tomorrow.` : e === 'refused' ? 'The AI declined to rewrite this ad. The original text is shown on the site; please check the ad.' : e.startsWith('invalid') ? 'The AI reply was not usable. The original text is shown on the site, and it will be tried again tomorrow.' : `The AI step failed (${e.slice(0, 120)}). It will be tried again tomorrow.`;
};

/** Scraped jobs are read-only: the source site owns the facts. Staff see the original text and the contacts we found. */
function Scraped({ job, locale }: { job: StaffJob; locale: string }) {
  const c = job.sourceContacts ?? { emails: [], phones: [], lines: [] };
  const none = !c.emails.length && !c.phones.length && !c.lines.length;
  return <>
    <div className="d-card" style={{ marginBottom: 18 }}>
      <div className="d-h"><h2>Details</h2><Pill v={pill(JOB_STATUS, job.status)} /></div>
      <p className="small">{job.displayEmployer}{job.displayEmployer !== job.employer ? ` (shown as confidential; real employer ${job.employer})` : ''} · {[job.city, job.country && COUNTRY_LABEL[job.country]].filter(Boolean).join(', ')}{job.remote ? ' · Remote' : ''}</p>
      <p className="small muted">Scraped from {job.sourceId}{job.url && <> · <a href={job.url} target="_blank" rel="noopener noreferrer">Open the original ad</a></>} · Closes {dateFmt(job.expiresAt, locale)}</p>
      {job.status === 'held' && <HeldReview id={job.id} />}
      {job.status === 'live' && <p className="small"><Link href={`/jobs/${encodeURIComponent(job.id)}`}>View on the site</Link></p>}
    </div>
    <div className="d-card" style={{ marginBottom: 18 }}>
      <div className="d-h"><h2>Employer contacts</h2><span className="small muted">Staff only. Never shown on the site.</span></div>
      {none ? <p className="small muted">No contact details in this ad.</p> : <ul className="small">
        {c.emails.map((e) => <li key={e}>Email: <a href={`mailto:${e}`}>{e}</a></li>)}
        {c.phones.map((p) => <li key={p}>Phone: <a href={`tel:${p.replace(/[^\d+]/g, '')}`} dir="ltr">{p}</a></li>)}
        {c.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>}
    </div>
    <div className="d-card" style={{ marginBottom: 18 }}>
      <div className="d-h"><h2>Shown on the site</h2><Pill v={rewriteState(job)} /></div>
      {job.rewriteError && !job.rewriteHash && <p className="small" style={{ color: 'var(--warn, #8a5a00)' }}>{reason(job.rewriteError)}</p>}
      {job.rewrittenAt && job.rewriteHash && <p className="small muted">Rewritten by AI on {dateFmt(job.rewrittenAt, locale)}.</p>}
      <div style={{ whiteSpace: 'pre-wrap' }} className="small">{job.description}</div>
      {job.descriptionAr && <><h3 style={{ marginTop: 16 }}>Arabic</h3><div dir="rtl" lang="ar" style={{ whiteSpace: 'pre-wrap' }} className="small">{job.descriptionAr}</div></>}
    </div>
    <div className="d-card">
      <div className="d-h"><h2>Original ad text</h2><span className="small muted">Contact details removed</span></div>
      <div style={{ whiteSpace: 'pre-wrap' }} className="small muted">{job.descriptionSource ?? '–'}</div>
    </div>
  </>;
}

export default async function Page({ params }: PageProps<'/[locale]/staff/jobs/[id]'>) {
  const { locale, id: raw } = await params; setRequestLocale(locale); const id = decodeURIComponent(raw);
  const job = await api<StaffJob>(`/staff/jobs/${encodeURIComponent(id)}`).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  return <>
    <StaffHead title={job.title} back={['/staff/jobs', 'Jobs']} />
    {job.origin === 'ingested' ? <Scraped job={job} locale={locale} /> : <div className="d-card"><JobForm job={job} employers={[]} /></div>}
  </>;
}
