'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { money, type PublicJob } from '@/lib/format';
import { DAYS, type Service } from '@/lib/services';
import { makeT } from '@/lib/t';
import { Ck } from '../icons';
import { FeedRow } from '../jobs';

/** Level cards: hover expands on desktop; on touch the first tap expands, the second opens the jobs list. */
export function StageCards({ levels }: { levels: { level: string; label: string; years: string; d: string; ex: string; img: string; fx: string; ar: number; fy: number }[] }) {
  const t = makeT(useLocale()); const router = useRouter(); const [on, setOn] = useState<number | null>(null);
  const hover = () => matchMedia('(hover:hover)').matches;
  return <div className="kst" id="kst" onMouseLeave={() => hover() && setOn(null)}>
    {levels.map((l, k) => <button key={l.level} type="button" className={`kst-c${on === k ? ' on' : ''}`} style={{ ['--k' as string]: k, ['--fx' as string]: l.fx, ['--ar' as string]: l.ar, ['--fy' as string]: l.fy }}
      onMouseOver={() => hover() && setOn(k)} onClick={() => { if (!hover() && on !== k) { setOn(k); return; } router.push(`/jobs?level=${l.level}`); }}>
      <span className="kst-ph" aria-hidden="true" style={{ backgroundImage: `url('${l.img}')` }} />
      <span className="kst-y">{t(l.years)}</span><b>{t(l.label)}</b>
      <span className="kst-more"><span className="kst-d">{t(l.d)}</span><span className="kst-e">{t(l.ex)}</span><span className="kst-go">{t(`Browse ${l.label.toLowerCase()} roles`)} <span className="ar">{t('→')}</span></span></span>
    </button>)}
  </div>;
}

/** Highlights each profile benefit as it scrolls past the middle of the screen. */
export function ProfileSteps({ items }: { items: string[] }) {
  const t = makeT(useLocale()); const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const f = () => ref.current?.querySelectorAll('li').forEach((li) => li.classList.toggle('on', li.getBoundingClientRect().top < innerHeight * 0.62));
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  return <ul className="kpr-s" ref={ref}>{items.map((x) => <li key={x}>{t(x)}</li>)}</ul>;
}

export function LatestRoles({ byLevel, tabs }: { byLevel: Record<string, PublicJob[]>; tabs: [string, string][] }) {
  const locale = useLocale(); const t = makeT(locale); const [f, setF] = useState(''); const [swap, setSwap] = useState(0);
  const list = (byLevel[f] ?? []).slice(0, 5);
  return <>
    <div className="khd"><h2>{t('Latest roles')}</h2><div className="klt">{tabs.map(([label, v]) => <button key={v} type="button" aria-pressed={f === v} onClick={() => { setF(v); setSwap((n) => n + 1); }}>{t(label)}</button>)}</div></div>
    <div className={`kjobs${swap ? ' swap' : ''}`} key={swap}>
      {list.length ? list.map((j, k) => <FeedRow key={j.id} j={j} k={k} t={t} locale={locale} />) : <p className="small" style={{ padding: '18px 0' }}>{t('New roles at this level are on their way. Upload your CV and we will match you.')}</p>}
    </div>
  </>;
}

function Panel({ s, i, price }: { s: Service; i: number; price?: string }) {
  const t = makeT(useLocale());
  return <div className="ksv-in">
    <p className="ksv-k">{t(s.lead ? 'For senior and C-suite leaders' : s.best)}</p>
    <h3>{t(s.n)}</h3><p className="ksv-s">{t(s.sub)}</p>
    <ul>{s.inc.map((x) => <li key={x}><Ck /><span>{t(x)}</span></li>)}</ul>
    <div className="ksv-f">{price ? <div><b className="num">{price}</b><small>{t(`One-time · ${DAYS[i]}`)}</small></div> : <span />}<Link href={`/solutions/${s.id}`} className="btn btn-g">{t(`View ${s.n}`)} <span className="ar">{t('→')}</span></Link></div>
  </div>;
}

/** Prices are optional: the homepage shows the services without them (client decision, 2026-12-13). */
export function ServicesTabs({ services, prices }: { services: Service[]; prices?: { minor: number; currency: string }[] }) {
  const locale = useLocale(); const t = makeT(locale); const [sel, setSel] = useState(0); const [acc, setAcc] = useState<number | null>(null);
  const p = (i: number) => (prices ? money(prices[i].minor, prices[i].currency, locale) : undefined);
  return <>
    <div className="ksv" id="ksv">
      <div className="ksv-tabs" role="tablist" aria-label={t('Career services')}>{services.map((s, i) => <button key={s.id} type="button" role="tab" id={`kt${i}`} aria-selected={i === sel} aria-controls="ksp" onClick={() => setSel(i)}><span>{t(s.n)}</span>{prices && <i className="num">{p(i)}</i>}</button>)}</div>
      <div className="ksv-p" id="ksp" role="tabpanel" aria-labelledby={`kt${sel}`}>{services.map((s, i) => <div key={s.id} className={`ksv-pane${i === sel ? ' on' : ''}`} aria-hidden={i !== sel}><Panel s={s} i={i} price={p(i)} /></div>)}</div>
    </div>
    <div className="kacc" id="kacc">{services.map((s, i) => <div key={s.id} className={`kac${acc === i ? ' open' : ''}`}>
      <button type="button" className="kac-h" aria-expanded={acc === i} onClick={() => setAcc(acc === i ? null : i)}><span>{t(s.n)}</span>{prices && <i className="num">{p(i)}</i>}</button>
      <div className="fwrap"><div className="fbody"><div className="kac-b"><Panel s={s} i={i} price={p(i)} /></div></div></div>
    </div>)}</div>
  </>;
}

export function HeroSearch({ countries }: { countries: [string, string][] }) {
  const t = makeT(useLocale()); const router = useRouter(); const [q, setQ] = useState(''); const [c, setC] = useState('');
  const [ph, setPh] = useState('Job title, skill or company');
  useEffect(() => { if (matchMedia('(max-width:700px)').matches) setPh(innerWidth < 400 ? 'Search jobs' : 'Job, skill or company'); }, []);
  return <form className="ks" id="hs" role="search" action="/jobs" onSubmit={(e) => { e.preventDefault(); const p = new URLSearchParams(); if (q.trim()) p.set('q', q.trim()); if (c) p.set('country', c); router.push(`/jobs${p.size ? `?${p}` : ''}`); }}>
    <label className="ks-f" htmlFor="hq"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input id="hq" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(ph)} autoComplete="off" aria-label={t('Job title, skill or company')} /></label>
    <label className="ks-f ks-loc" htmlFor="hl"><select id="hl" name="country" value={c} onChange={(e) => setC(e.target.value)} aria-label={t('Location')}><option value="">{t('All GCC')}</option>{countries.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>
    <button className="btn ks-go" type="submit" aria-label={t('Search jobs')}>{t('Search jobs')}</button>
  </form>;
}
