'use client';
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { get, post } from '@/lib/api.client';
import { dateFmt } from '@/lib/format';
import type { Resume } from '@/lib/dash';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { CreditOffer, type Offers } from './Offer';

type Kind = 'tailor_cv' | 'summary' | 'cover_email';
interface Req { id: string; kind: Kind; status: string; createdAt: string; result: { versionId: string; content: any } | null; input?: { jobId: string | null } }
const KINDS: [Kind, string, string][] = [
  ['tailor_cv', 'Tailor my CV to a job', 'Uses 1 tailoring credit. Rewrites your CV around one job, using only facts from your CV.'],
  ['summary', 'Profile summary', 'A 60 to 90 word summary for your profile or LinkedIn.'],
  ['cover_email', 'Cover email', 'A short email to the hiring team for one job.'],
];
const NO_CREDIT = 'entitlement_required:ai_cv_tailoring';
/** Where to go to fix a problem, and what that button says. */
const FIX: Record<string, [string, string]> = {
  job_needed: ['/jobs', 'Find a job'], 'consent_required:ai_processing': ['/dashboard/settings', 'Open settings'], job_not_found: ['/jobs', 'Find a job'],
  resume_required: ['/dashboard/profile', 'Open Profile & CVs'], resume_rejected: ['/dashboard/profile', 'Open Profile & CVs'], resume_text_unavailable: ['/dashboard/profile', 'Open Profile & CVs'],
};
const LABEL: Record<string, string> = { tailor_cv: 'Tailored CV', summary: 'Profile summary', cover_email: 'Cover email' };

function Output({ kind, c }: { kind: Kind; c: any }) {
  const { t } = { t: makeT(useLocale()) };
  const text = kind === 'summary' ? c.summary : kind === 'cover_email' ? `Subject: ${c.subject}\n\n${c.body}`
    : [c.headline, '', c.summary, '', 'Skills: ' + c.skills.join(', '), '', ...c.experience.flatMap((e: any) => [`${e.title}, ${e.company} · ${e.location} · ${e.dates}`, ...e.bullets.map((b: string) => `• ${b}`), '']),
      ...(c.education.length ? ['Education', ...c.education.map((e: any) => `${e.qualification}, ${e.institution} ${e.year}`), ''] : []), ...(c.certifications.length ? ['Certifications: ' + c.certifications.join(', ')] : [])].join('\n');
  return <div className="stack">
    <div className="ai-out" dir="auto">{text}</div>
    {kind === 'tailor_cv' && c.gaps?.length > 0 && <div className="d-card" style={{ background: 'var(--soft)' }}><b>{t('Only for you: what this job asks for that your CV does not show')}</b><ul style={{ margin: '8px 0 0', paddingInlineStart: 18 }}>{c.gaps.map((g: string) => <li key={g} className="small">{g}</li>)}</ul></div>}
    <div><button type="button" className="btn btn-o btn-sm" onClick={() => navigator.clipboard.writeText(text)}>{t('Copy text')}</button></div>
    <p className="small">{t('AI drafts can contain mistakes. Check every line before you use it.')}</p>
  </div>;
}

export function AiTools({ resumes, jobs, initialJob, history, credits, consent, offers }: { resumes: Resume[]; jobs: { id: string; title: string; employer: string }[]; initialJob?: string; history: Req[]; credits: number; consent: boolean; offers: Offers }) {
  const locale = useLocale(); const t = makeT(locale); const router = useRouter();
  const usable = resumes.filter((r) => r.scanStatus === 'clean' && r.hasText);
  const [kind, setKind] = useState<Kind>(initialJob ? 'tailor_cv' : 'summary'); const [resumeId, setResumeId] = useState(usable[0]?.id ?? ''); const [jobId, setJobId] = useState(initialJob ?? jobs[0]?.id ?? '');
  const [out, setOut] = useState<string | null>(history[0]?.id ?? null); const [cur, setCur] = useState<Req | null>(null); const [busy, setBusy] = useState(false); const [lang, setLang] = useState<'en' | 'ar'>(locale as 'en' | 'ar');
  // A problem stays on the page with the way to fix it, instead of flashing by in a popup.
  const [problem, setProblem] = useState<string | null>(null); const [noCredit, setNoCredit] = useState(credits <= 0);
  useEffect(() => setNoCredit(credits <= 0), [credits]); useEffect(() => setProblem(null), [kind, jobId, resumeId]);
  useEffect(() => {
    if (!out) return; let stop = false;
    const tick = async () => { const r = await get<Req>(`/me/ai/requests/${out}`); if (stop || !r.ok) return; setCur(r.data); if (['queued', 'running'].includes(r.data.status)) setTimeout(tick, 2000); else router.refresh(); };
    tick(); return () => { stop = true; };
  }, [out, router]);
  if (!consent) return <div className="d-card"><b>{t('Allow AI processing first')}</b><p className="small" style={{ margin: '8px 0 14px' }}>{t('To use these tools, your CV text is sent to our AI provider. Nothing is used to train models.')}</p><Link href="/dashboard/settings" className="btn btn-g btn-sm">{t('Open settings')}</Link></div>;
  if (!usable.length) return <div className="d-card"><b>{t('Upload a CV first')}</b><p className="small" style={{ margin: '8px 0 14px' }}>{t('We need a PDF or Word CV with selectable text.')}</p><Link href="/dashboard/profile" className="btn btn-g btn-sm">{t('Upload CV')}</Link></div>;
  const needsJob = kind !== 'summary';
  async function run() {
    if (kind === 'tailor_cv' && !jobId) { setProblem('job_needed'); return; }
    setBusy(true); setProblem(null);
    const r = await post<Req>('/me/ai/requests', { kind, resumeId, jobId: needsJob || jobId ? jobId || null : null, locale: lang }); setBusy(false);
    if (!r.ok) { if (r.error === NO_CREDIT) setNoCredit(true); setProblem(r.error ?? 'unknown'); return; }
    setOut(r.data.id); setCur(r.data);
  }
  const offer = problem === NO_CREDIT || (kind === 'tailor_cv' && noCredit); const fix = problem ? FIX[problem] : undefined;
  return <div className="d-g" style={{ padding: 0 }}>
    <div className="d-main">
      <div className="d-card stack">
        <div className="multi" role="radiogroup">{KINDS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(l)}</button>)}</div>
        <p className="small">{t(KINDS.find((k) => k[0] === kind)![2])}{kind === 'tailor_cv' && <> <b>{t(`${credits} credits left.`)}</b></>}</p>
        <div className="two">
          <div className="fld"><label htmlFor="ai-cv">{t('CV')}</label><select id="ai-cv" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>{usable.map((r) => <option key={r.id} value={r.id}>{r.fileName}</option>)}</select></div>
          <div className="fld"><label htmlFor="ai-lang">{t('Language')}</label><select id="ai-lang" value={lang} onChange={(e) => setLang(e.target.value as 'en' | 'ar')}><option value="en">English</option><option value="ar">العربية</option></select></div>
        </div>
        <div className="fld"><label htmlFor="ai-job">{t(needsJob ? 'Job' : 'Job (optional)')}</label><select id="ai-job" value={jobId} onChange={(e) => setJobId(e.target.value)}>{!needsJob && <option value="">{t('No specific job')}</option>}{jobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.employer}</option>)}</select>
          <span className="small">{t('Jobs you applied to or opened from a job page.')} <Link href="/jobs">{t('Find a job')}</Link></span></div>
        {problem && !offer && <div className="dx-problem" role="alert"><p>{t(problem === 'job_needed' ? 'Choose a job to tailor for.' : errorText(problem))}</p>{fix && <Link href={fix[0]} className="btn btn-o btn-sm">{t(fix[1])}</Link>}</div>}
        {offer ? <CreditOffer offers={offers} freeDrafts={problem !== NO_CREDIT || kind === 'tailor_cv'} />
          : <div><button type="button" className="btn btn-g" onClick={run} disabled={busy || (cur?.status === 'queued' || cur?.status === 'running')}>{t('Generate')}</button></div>}
      </div>
      {cur && <div className="d-card"><div className="d-h"><h2>{t(LABEL[cur.kind])}</h2><span className="small">{dateFmt(cur.createdAt, locale)}</span></div>
        {['queued', 'running'].includes(cur.status) && <p className="small">{t('Working on it. This usually takes under a minute. We also email you when it is ready.')}</p>}
        {cur.status === 'succeeded' && cur.result && <Output kind={cur.kind} c={cur.result.content} />}
        {cur.status === 'rejected' && <p className="form-err">{t('We could not produce a draft that sticks to the facts in your CV, so we did not show it. Your credit was returned.')}</p>}
        {cur.status === 'failed' && <p className="form-err">{t('This request failed. Your credit was returned. Please try again.')}</p>}
      </div>}
    </div>
    <aside className="d-side"><div className="d-card"><div className="d-h"><h2>{t('History')}</h2></div>
      {history.length ? history.map((h) => <button key={h.id} type="button" className="d-mini" style={{ display: 'block', width: '100%', textAlign: 'start', background: out === h.id ? 'var(--soft)' : 'none', border: 0, cursor: 'pointer' }} onClick={() => setOut(h.id)}><b>{t(LABEL[h.kind])}</b><small>{dateFmt(h.createdAt, locale)} · {t(h.status)}</small></button>) : <p className="small">{t('Nothing yet.')}</p>}
    </div></aside>
  </div>;
}
