'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { STAGE_LABEL, STAGES, type App } from '@/lib/dash';
import { dateFmt, type PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { Mark } from '@/components/jobs';
import { WithdrawButton } from './DashClient';

const SHOWN = 5;
const STEPS = [...STAGES, 'offer'];
const stepOf = (s: string) => (s === 'hired' ? 'offer' : STEPS.includes(s) ? s : 'closed');

/** Every application on one line of stages. Picking a stage filters the list under it. */
export function Tracker({ apps }: { apps: App[] }) {
  const locale = useLocale(); const t = makeT(locale);
  const [only, setOnly] = useState<string | null>(null); const [all, setAll] = useState(false);
  const count = (s: string) => apps.filter((a) => stepOf(a.status) === s).length;
  const closed = count('closed');
  const list = only ? apps.filter((a) => stepOf(a.status) === only) : apps;
  const shown = all ? list : list.slice(0, SHOWN);
  const pick = (s: string) => { setOnly(only === s ? null : s); setAll(false); };
  if (!apps.length) return <p className="small">{t('No applications yet.')} <Link className="dx-link" href="/jobs">{t('Browse roles')}</Link></p>;
  return <>
    <p className="small">{t('Where each application is now. Pick a stage to see only those.')}</p>
    <div className="dx-steps">{[...STEPS, ...(closed ? ['closed'] : [])].map((s) => { const n = count(s);
      return <button key={s} type="button" className={`${n ? 'has' : ''}${s === 'closed' ? ' end' : ''}`} aria-pressed={only === s} onClick={() => pick(s)}><i className="num">{n}</i><span>{t(s === 'closed' ? 'Closed' : STAGE_LABEL[s])}</span></button>; })}</div>
    <div className="dx-apps">
      {shown.map((a) => { const k = STAGES.indexOf(a.status);
        return <div key={a.id} className="d-app">
          <div className="d-app-t"><Mark j={{ ...a.job } as PublicJob} t={t} /><div><b><Link href={`/jobs/${encodeURIComponent(a.job.id)}`}>{a.job.title}</Link></b><small>{[a.job.employer, a.job.city && t(a.job.city)].filter(Boolean).join(' · ')}</small><small>{t(a.via === 'agent' ? 'Applied by Career Navigator' : a.via === 'swipe' ? 'Applied by swipe' : 'Applied')} {dateFmt(a.createdAt, locale)}</small></div></div>
          {k < 0 ? <div className="dx-app-r"><span className={`pill ${a.status === 'offer' || a.status === 'hired' ? 'ok' : 'bad'}`}>{t(STAGE_LABEL[a.status] ?? a.status)}</span></div>
            : <div className="dx-app-r"><ol className="d-track">{STAGES.map((st, i) => <li key={st} className={i < k ? 'done' : i === k ? 'now' : ''} aria-current={i === k ? 'step' : undefined}>{t(STAGE_LABEL[st])}</li>)}</ol><WithdrawButton id={a.id} /></div>}
        </div>; })}
      {!list.length && <p className="small dx-none">{t('No applications at this stage.')}</p>}
    </div>
    {list.length > SHOWN && <button type="button" className="dx-all" aria-expanded={all} onClick={() => setAll(!all)}>{t(all ? 'Show less' : `Show all ${list.length}`)}</button>}
  </>;
}
