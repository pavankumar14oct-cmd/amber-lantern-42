'use client';
import { useEffect, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { post } from '@/lib/api.client';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { Drawer, useToast } from '../Shell';
import { Bolt, Ck, Search, X } from '../icons';

export interface FacetGroup { key: string; title: string; options: { value: string; label: string; n?: number }[] }

/** Filter column: every change rewrites the URL, so results are server-rendered and shareable. */
export function Filters({ groups, selected, pk }: { groups: FacetGroup[]; selected: Record<string, string[]>; pk: boolean }) {
  const t = makeT(useLocale()); const router = useRouter(); const path = usePathname(); const [, start] = useTransition();
  const [open, setOpen] = useState<Record<string, boolean>>({ level: true });
  const [mobile, setMobile] = useState(false);
  // On phones the "Filters" button sits above the results; it signals this column with an event.
  useEffect(() => { const f = () => setMobile(true); addEventListener('kc:filters', f); return () => removeEventListener('kc:filters', f); }, []);
  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(location.search); mut(p); p.delete('page');
    start(() => router.push(`${path}${p.size ? `?${p}` : ''}`, { scroll: false }));
  };
  const toggle = (k: string, v: string, on: boolean) => push((p) => {
    const cur = new Set((p.get(k) ?? '').split(',').filter(Boolean)); on ? cur.add(v) : cur.delete(v);
    cur.size ? p.set(k, [...cur].join(',')) : p.delete(k);
  });
  return <>
    <aside className={`side${mobile ? ' open' : ''}`} id="side">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="sh"><b>{t('Filters')}</b><button type="button" className="x mfilter" aria-label={t('Close filters')} onClick={() => setMobile(false)}><X /></button></div>
      {groups.map((g) => <div key={g.key} className={`fgrp${open[g.key] ? ' open' : ''}`}>
        <button type="button" className="fsum" aria-expanded={!!open[g.key]} onClick={() => setOpen((o) => ({ ...o, [g.key]: !o[g.key] }))}><h4>{t(g.title)}</h4><em className="fcnt">{selected[g.key]?.length || ''}</em></button>
        <div className="fwrap"><div className="fbody"><div className="fin">
          {g.options.map((o) => <label key={o.value} className="opt"><input type="checkbox" checked={selected[g.key]?.includes(o.value) ?? false} onChange={(e) => toggle(g.key, o.value, e.target.checked)} />{t(o.label)}{o.n !== undefined && <span className="c">{o.n}</span>}</label>)}
        </div></div></div>
      </div>)}
      <div className={`fgrp${open.pk ? ' open' : ''}`}>
        <button type="button" className="fsum" aria-expanded={!!open.pk} onClick={() => setOpen((o) => ({ ...o, pk: !o.pk }))}><h4>{t('Package')}</h4></button>
        <div className="fwrap"><div className="fbody"><div className="fin"><label className="opt"><input type="checkbox" checked={pk} onChange={(e) => push((p) => (e.target.checked ? p.set('salaryMin', '1') : p.delete('salaryMin')))} />{t('Package band shown')}</label></div></div></div>
      </div>
      <button type="button" className="btn btn-o btn-sm" onClick={() => start(() => router.push(path))}>{t('Clear all filters')}</button>
    </aside>
    {mobile && <div className="scrim on" onClick={() => setMobile(false)} />}
  </>;
}

export function SearchBar({ q }: { q: string }) {
  const t = makeT(useLocale()); const router = useRouter(); const path = usePathname(); const [v, setV] = useState(q);
  return <form className="jsearch" id="js" role="search" onSubmit={(e) => { e.preventDefault(); const p = new URLSearchParams(location.search); v.trim() ? p.set('q', v.trim()) : p.delete('q'); p.delete('page'); router.push(`${path}${p.size ? `?${p}` : ''}`); }}>
    <div className="in"><Search /><input value={v} onChange={(e) => setV(e.target.value)} placeholder={t('Search by title, company, city or function')} aria-label={t('Search jobs')} /></div>
    <button className="btn btn-g" type="submit">{t('Search')}</button>
  </form>;
}

/** Phones: opens the filter column as a sheet. It sits right above the results, next to the sort order. */
export function FiltersButton() {
  const t = makeT(useLocale());
  return <button type="button" className="btn btn-o btn-sm mfilter" onClick={() => dispatchEvent(new Event('kc:filters'))}>{t('Filters')}</button>;
}

export function SortSelect({ value }: { value: string }) {
  const t = makeT(useLocale()); const router = useRouter(); const path = usePathname();
  return <div className="sel"><select aria-label={t('Sort')} value={value} onChange={(e) => { const p = new URLSearchParams(location.search); p.set('sort', e.target.value); p.delete('page'); router.push(`${path}?${p}`, { scroll: false }); }}>
    <option value="relevance">{t('Best match')}</option><option value="newest">{t('Newest first')}</option></select></div>;
}

/** Apply button: one click for signed-in seekers; otherwise explains that a free profile is needed. */
export function ApplyButton({ jobId, title, sub, signedIn, applied: initial, big }: { jobId: string; title: string; sub: string; signedIn: boolean; applied: boolean; big?: boolean }) {
  const t = makeT(useLocale()); const toast = useToast(); const router = useRouter();
  const [applied, setApplied] = useState(initial); const [busy, setBusy] = useState(false); const [drawer, setDrawer] = useState(false); const [done, setDone] = useState(false);
  const next = encodeURIComponent(`/jobs/${encodeURIComponent(jobId)}`);
  async function apply() {
    if (applied) { toast('You already applied to this role'); return; }
    if (!signedIn) { setDrawer(true); return; }
    setBusy(true);
    const r = await post(`/jobs/${encodeURIComponent(jobId)}/apply`, {});
    setBusy(false);
    if (r.ok || r.error === 'already_applied') { setApplied(true); if (r.ok) { setDone(true); setDrawer(true); } else toast('You already applied to this role'); router.refresh(); return; }
    if (r.error === 'resume_required') { toast('Add your CV to continue'); router.push(`/upload-cv?next=${next}`); return; }
    if (r.status === 401) { setDrawer(true); return; }
    toast(errorText(r.error));
  }
  return <>
    <button type="button" className={`btn btn-g${big ? '' : ' btn-sm'}${applied ? ' done-b' : ''}`} onClick={apply} disabled={busy}>
      {applied ? t('Applied ✓') : t(signedIn ? 'Apply in 1 click' : 'Apply via Concierge')}{big && !applied && <> <span className="ar">{t('→')}</span></>}
    </button>
    <Drawer open={drawer} onClose={() => setDrawer(false)} title={t(done ? 'Application sent' : 'Apply via Concierge')} sub={sub}
      footer={done ? <><Link href="/dashboard" className="btn btn-o">{t('Track applications')}</Link><button className="btn btn-g" onClick={() => setDrawer(false)}>{t('Done')}</button></>
        : <><Link href={`/sign-in?next=${next}`} className="btn btn-o">{t('Sign in')}</Link><Link href={`/sign-up?next=${next}`} className="btn btn-g">{t('Create free profile')}</Link></>}>
      <div className="dr-b">
        {done ? <div className="done"><span className="ck"><Ck /></span><h3 style={{ fontSize: 24 }}>{t('Thank you.')}</h3>
          <p className="small" style={{ maxWidth: '36ch' }}>{t('Your application is with our concierge team. Here’s what happens next.')}</p>
          <div className="tl"><div><i>1</i><p><b>{t('Concierge review')}</b><span>{t('Within 48 hours')}</span></p></div><div><i>2</i><p><b>{t('Positioning call')}</b><span>{t('If there’s a fit, day 3–5')}</span></p></div><div><i>3</i><p><b>{t('Introduction to the recruiter')}</b><span>{t('Week 1–2')}</span></p></div></div></div>
          : <>
            <div className="oc-mini" style={{ cursor: 'default' }}><Bolt /><span><b>{t('Fill in your details once. Apply to any role in one click.')}</b> {t('Create a free profile with your CV, notice period and target markets, and every application after that takes a single tap.')}</span></div>
            <p className="small">{t(`You are applying for ${title}.`)} {t('Your details go only to the Khaleej Careers concierge. We never share your CV without asking you first.')}</p>
          </>}
      </div>
    </Drawer>
  </>;
}

/**
 * Minimum match slider on Find Jobs. Seekers: drag to set the bar; the count updates live from every role's score,
 * and the list reloads when you let go. 50 means "any match" (the filter is off). Visitors see it locked, with a way in.
 */
export function MatchFilter({ value, scores, signedIn }: { value: number; scores: number[]; signedIn: boolean }) {
  const t = makeT(useLocale()); const router = useRouter(); const path = usePathname();
  const [v, setV] = useState(value || 50); const [pending, start] = useTransition();
  useEffect(() => setV(value || 50), [value]);
  const n = v <= 50 ? scores.length : scores.filter((s) => s >= v).length;
  const commit = (x: number) => { const p = new URLSearchParams(location.search); if (x <= 50) p.delete('match'); else p.set('match', String(x)); p.delete('page'); start(() => router.push(`${path}${p.size ? `?${p}` : ''}`, { scroll: false })); };
  if (!signedIn) return <div className="mf lock">
    <div className="mf-h"><b>{t('Minimum match')}</b><span><Link href="/sign-up?next=/jobs">{t('Create your profile')}</Link> {t('to filter roles by how well they fit you.')}</span></div>
    <input className="kc-range" type="range" min={50} max={95} step={5} value={80} disabled aria-label={t('Minimum match')} style={{ ['--v' as string]: '66.7%' }} readOnly />
  </div>;
  return <div className={`mf${pending ? ' busy' : ''}`}>
    <div className="mf-h"><label htmlFor="mf-r"><b>{t('Minimum match')}</b></label>
      <span className="num">{v <= 50 ? t('Any match') : `${v}%+`} · {n} {t(n === 1 ? 'role' : 'roles')}</span></div>
    <input id="mf-r" className="kc-range" type="range" min={50} max={95} step={5} value={v} style={{ ['--v' as string]: `${((v - 50) / 45) * 100}%` }} aria-valuetext={v <= 50 ? t('Any match') : `${v}%`}
      onChange={(e) => setV(+e.target.value)} onPointerUp={(e) => commit(+(e.target as HTMLInputElement).value)} onKeyUp={(e) => commit(+(e.target as HTMLInputElement).value)} />
    <div className="mf-ticks num" aria-hidden="true">{[50, 60, 70, 80, 90].map((x) => <span key={x} style={{ insetInlineStart: `calc(12px + (100% - 24px) * ${(x - 50) / 45})` }}>{x === 50 ? t('Any') : `${x}%`}</span>)}</div>
  </div>;
}
