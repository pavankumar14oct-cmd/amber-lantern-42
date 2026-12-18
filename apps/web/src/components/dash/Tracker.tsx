'use client';
import { useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { STAGE_LABEL, STAGES, type App } from '@/lib/dash';
import { dateFmt, type PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { Mark } from '@/components/jobs';
import { WithdrawButton } from './DashClient';

const PREVIEW = 3; // more than this and the list offers "Show all"
const STEPS = [...STAGES, 'offer'];
const stepOf = (s: string) => (s === 'hired' ? 'offer' : STEPS.includes(s) ? s : 'closed');

/** The line of stages plus the applications under it. Picking a stage filters the list. The list scrolls in its own space. */
function Board({ apps }: { apps: App[] }) {
  const locale = useLocale(); const t = makeT(locale);
  const [only, setOnly] = useState<string | null>(null);
  const count = (s: string) => apps.filter((a) => stepOf(a.status) === s).length;
  const list = only ? apps.filter((a) => stepOf(a.status) === only) : apps;
  return <>
    <div className="dx-steps">{[...STEPS, ...(count('closed') ? ['closed'] : [])].map((s) => { const n = count(s);
      return <button key={s} type="button" className={`${n ? 'has' : ''}${s === 'closed' ? ' end' : ''}`} aria-pressed={only === s} onClick={() => setOnly(only === s ? null : s)}><i className="num">{n}</i><span>{t(s === 'closed' ? 'Closed' : STAGE_LABEL[s])}</span></button>; })}</div>
    <div className="dx-apps" tabIndex={0} role="region" aria-label={t('Your applications')}>
      {list.map((a) => { const k = STAGES.indexOf(a.status);
        return <div key={a.id} className="d-app">
          <div className="d-app-t"><Mark j={{ ...a.job } as PublicJob} t={t} /><div><b><Link href={`/jobs/${encodeURIComponent(a.job.id)}`}>{a.job.title}</Link></b><small>{[a.job.employer, a.job.city && t(a.job.city)].filter(Boolean).join(' · ')}</small><small>{t(a.via === 'agent' ? 'Applied by Career Navigator' : a.via === 'swipe' ? 'Applied by swipe' : 'Applied')} {dateFmt(a.createdAt, locale)}</small></div></div>
          {k < 0 ? <div className="dx-app-r"><span className={`pill ${a.status === 'offer' || a.status === 'hired' ? 'ok' : 'bad'}`}>{t(STAGE_LABEL[a.status] ?? a.status)}</span></div>
            : <div className="dx-app-r"><ol className="d-track">{STAGES.map((st, i) => <li key={st} className={i < k ? 'done' : i === k ? 'now' : ''} aria-current={i === k ? 'step' : undefined}>{t(STAGE_LABEL[st])}</li>)}</ol><WithdrawButton id={a.id} /></div>}
        </div>; })}
      {!list.length && <p className="small dx-none">{t('No applications at this stage.')}</p>}
    </div>
  </>;
}

/** Application status on the dashboard. "Show all" opens every application in a window on top of the page. */
export function Tracker({ apps }: { apps: App[] }) {
  const t = makeT(useLocale()); const win = useRef<HTMLDialogElement>(null);
  if (!apps.length) return <>
    <ol className="dx-steps dx-steps-off" aria-hidden="true">{STEPS.map((s) => <li key={s}><i className="num">0</i><span>{t(STAGE_LABEL[s])}</span></li>)}</ol>
    <div className="dx-empty">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM9 8.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2.5M4 13h16M12 12v2" /></svg>
      <h3>{t('No applications yet')}</h3>
      <p>{t('Apply to a role and follow it here, from applied to offer.')}</p>
      <div><Link href="/jobs" className="btn btn-g btn-sm">{t('Browse roles')}</Link><Link href="/dashboard/discover" className="btn btn-o btn-sm">{t('Open Discover')}</Link></div>
    </div>
  </>;
  return <>
    <p className="small">{t('Where each application is now. Pick a stage to see only those.')}</p>
    <Board apps={apps} />
    {apps.length > PREVIEW && <button type="button" className="dx-all" aria-haspopup="dialog" onClick={() => win.current?.showModal()}>{t(`Show all ${apps.length}`)}</button>}
    {/* A click on the dialog element itself is a click on the backdrop. */}
    <dialog ref={win} className="dx-win" aria-labelledby="dxwin" onClick={(e) => { if (e.target === e.currentTarget) win.current?.close(); }}>
      <div className="dx-win-in">
        <div className="d-h"><h2 id="dxwin">{t('Your applications')} <i className="dx-n num">{apps.length}</i></h2>
          <button type="button" className="dx-x" aria-label={t('Close')} onClick={() => win.current?.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
        <Board apps={apps} />
      </div>
    </dialog>
  </>;
}
