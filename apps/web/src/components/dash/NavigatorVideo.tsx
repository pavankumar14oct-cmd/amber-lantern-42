'use client';
import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { makeT } from '@/lib/t';
import { startWalk } from '../walk/engine';
import { WalkFrame } from '../walk/Frame';

/** What Career Navigator does, in about 25 seconds: set up an agent, it applies, agencies get an introduction, it all shows in the tracker. Names and numbers are examples. */
const CHAPTERS: [string, string][] = [['Set it up', 'Roles and countries'], ['It applies for you', 'With your CV'], ['Agencies meet you', 'A short introduction'], ['You follow it', 'In your dashboard']];
const JOBS: [string, string, string][] = [['AN', 'Finance Manager', 'Dubai'], ['FC', 'Financial Controller', 'Doha'], ['HF', 'Head of Finance', 'Dubai']];
const STAGES = ['Applied', 'Viewed', 'Shortlisted', 'Interview', 'Offer'];

export function NavigatorVideo() {
  const locale = useLocale(); const t = makeT(locale); const ar = locale === 'ar';
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current ? startWalk(root.current, { width: 640, ar, t, make: ({ kids, on, text, sleep, to, at, click, say, type }) => {
    const name = t('Finance leadership'); const V = ['n1', 'n2', 'n3', 'n4'];
    const view = (k: string) => V.forEach((v) => on(v, v === k));
    const pick = (k: string, ...is: number[]) => kids(k).forEach((c, i) => c.classList.toggle('on', is.includes(i)));
    const jobs = (n: number) => { kids('njobs').forEach((r, i) => r.classList.toggle('on', i < n)); text('ncount', t(`${n} applied`)); };
    const stage = (v: number[]) => kids('nstg').forEach((d, i) => { d.classList.toggle('on', v[i] > 0); d.firstElementChild!.textContent = String(v[i]); });
    const s1 = 'Tell your job agent which roles and countries you want.', s2 = 'It checks for new roles every few hours and applies with your CV.', s3 = 'Your CV is introduced to recruitment agencies you choose.', s4 = 'Every application shows up in your dashboard.';
    return {
      reset: () => { view('n1'); say(s1); text('nname', ''); pick('nroles'); pick('nctry'); jobs(0); pick('nloc'); text('nsend', t('Send to 0 agencies')); on('nsent', false); stage([0, 0, 0, 0, 0]); },
      scenes: [
        { ms: 7600, play: async () => {
          at(560, 360); await sleep(300); to('nname', 0.3); await sleep(800); click(); await type('nname', name); await sleep(300);
          for (const [k, i, all] of [['nroles', 0, [0]], ['nroles', 2, [0, 2]], ['nctry', 0, [0]], ['nctry', 2, [0, 2]]] as [string, number, number[]][]) { to(kids(k)[i]); await sleep(750); click(); pick(k, ...all); await sleep(120); }
          to('nmake'); await sleep(850); click(); await sleep(350);
        }, end: () => { text('nname', name); pick('nroles', 0, 2); pick('nctry', 0, 2); } },
        { ms: 5600, play: async () => { view('n2'); say(s2); at(590, 330); await sleep(1200); for (let i = 1; i <= JOBS.length; i++) { jobs(i); await sleep(850); } await sleep(1700); }, end: () => { view('n2'); say(s2); jobs(JOBS.length); } },
        { ms: 6000, play: async () => {
          view('n3'); say(s3); await sleep(700); to(kids('nloc')[0]); await sleep(850); click(); pick('nloc', 0); text('nsend', t('Send to 40 agencies')); to(kids('nloc')[2]); await sleep(850); click(); pick('nloc', 0, 2); text('nsend', t('Send to 52 agencies'));
          to('nsend'); await sleep(900); click(); await sleep(300); on('nsent'); await sleep(1900);
        }, end: () => { view('n3'); say(s3); pick('nloc', 0, 2); text('nsend', t('Send to 52 agencies')); on('nsent'); } },
        { ms: 6000, play: async () => { view('n4'); say(s4); at(590, 330); stage([3, 0, 0, 0, 0]); for (const v of [[2, 1, 0, 0, 0], [1, 1, 1, 0, 0], [1, 1, 0, 1, 0]]) { await sleep(1200); stage(v); } await sleep(2200); }, end: () => { view('n4'); say(s4); stage([1, 1, 0, 1, 0]); } },
      ],
    };
  } }) : undefined, [ar]); // eslint-disable-line react-hooks/exhaustive-deps

  const chips = (k: string, xs: string[]) => <div className="wt-chips" data-k={k}>{xs.map((x) => <span key={x} className="wt-chip">{t(x)}</span>)}</div>;
  return <div>
    <WalkFrame rootRef={root} chapters={CHAPTERS} small t={t}>
      <div className="wt-view wt-nv on" data-k="n1"><div className="wt-c"><h4>{t('New job agent')}</h4>
        <div className="wt-lab">{t('Agent name')}</div><div className="wt-in" data-k="nname" />
        <div className="wt-lab">{t('Roles')}</div>{chips('nroles', ['Finance Manager', 'Accountant', 'Head of Finance'])}
        <div className="wt-lab">{t('GCC locations')}</div>{chips('nctry', ['UAE', 'Saudi Arabia', 'Qatar', 'Kuwait'])}
        <span className="wt-gbtn" data-k="nmake">{t('Create agent')}</span></div></div>
      <div className="wt-view wt-nv" data-k="n2"><div className="wt-c"><h4>{t('Finance leadership')}<em data-k="ncount" /></h4>
        <div className="wt-jobs" data-k="njobs">{JOBS.map(([m, n, c]) => <div key={n}><span className="wt-av">{m}</span><span>{t(n)}<small>{t(c)}</small></span><em>✓ {t('Applied')}</em></div>)}</div></div></div>
      <div className="wt-view wt-nv" data-k="n3"><div className="wt-c"><h4>{t('Agency introductions')}</h4>
        <div className="wt-lab">{t('Locations')}</div><div className="wt-chips" data-k="nloc">{([['Dubai', 40], ['Riyadh', 25], ['Doha', 12]] as [string, number][]).map(([c, n]) => <span key={c} className="wt-chip">{t(c)} ({n})</span>)}</div>
        <div className="wt-lab">{t('CV to send')}</div><div className="wt-in" dir="ltr">Sara_Ahmed_CV.pdf</div>
        <span className="wt-gbtn" data-k="nsend" /><div className="wt-sent" data-k="nsent">✓ {t('Introductions are on their way.')}</div></div></div>
      <div className="wt-view wt-nv" data-k="n4"><div className="wt-c"><h4>{t('Application status')}</h4>
        <div className="wt-stg" data-k="nstg">{STAGES.map((s) => <div key={s}><i>0</i>{t(s)}</div>)}</div></div></div>
    </WalkFrame>
    <p className="dx-fine">{t('Names and numbers in this video are examples.')}</p>
  </div>;
}
