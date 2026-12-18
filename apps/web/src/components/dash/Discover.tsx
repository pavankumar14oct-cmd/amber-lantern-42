'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { get, post } from '@/lib/api.client';
import { band, COUNTRY_LABEL, LEVEL_LABEL, TYPE_LABEL } from '@/lib/format';
import { reasonText, tasteText, type Deck, type DeckJob, type Taste } from '@/lib/discover';
import { makeT } from '@/lib/t';
import { Mark } from '@/components/jobs';

const THRESHOLD = 110; // px of drag that commits a swipe
const FLICK = 40; // a quick flick commits sooner, but not for less than this
const UNDO_MS = 5000; // a right swipe waits this long before applying, so it can be undone

type Toast = { id: number; kind: 'pass' | 'like' | 'auto'; job: DeckJob; left: number; at?: number; n?: number; more?: number };

type View = 'cards' | 'list';
const VIEW_KEY = 'kc:discover-view';
const LIST_MAX = 30; // the most the API returns at once

const NO_TASTE: Taste = { swipes: 0, likes: 0, passes: 0, likesMost: [], passesMost: [] };

/** home: deck only, for the home page. guest: not signed in, so nothing is saved and a right swipe asks them to join. */
export function Discover({ initial, taste: initialTaste = NO_TASTE, home, guest }: { initial: Deck; taste?: Taste; home?: boolean; guest?: boolean }) {
  const locale = useLocale(); const t = makeT(locale);
  const [cards, setCards] = useState<DeckJob[]>(initial.jobs);
  const cardsRef = useRef(cards); cardsRef.current = cards;
  const [remaining, setRemaining] = useState(initial.remaining);
  const [hasCv] = useState(initial.hasCv);
  const [toast, setToast] = useState<Toast | null>(null);
  const [needCv, setNeedCv] = useState(false); const [join, setJoin] = useState(false);
  const [taste, setTaste] = useState(initialTaste);
  const [err, setErr] = useState('');
  const [fly, setFly] = useState<{ id: string; dir: 1 | -1 } | null>(null);
  const [back, setBack] = useState<{ id: string; dir: 1 | -1 } | null>(null); // a card brought back by undo slides in from where it left
  const pending = useRef<{ job: DeckJob; timer: ReturnType<typeof setTimeout> } | null>(null);
  const seen = useRef(new Set(initial.jobs.map((j) => j.id)));
  // Apply to all: one press applies to every role in the queue, and the stack swipes itself right.
  const [ask, setAsk] = useState(false); const [auto, setAuto] = useState<'idle' | 'busy'>('idle');
  // Minimum match: 50 means any. Filters the stack and what Apply to all sends to.
  const [min, setMin] = useState(50); const [minV, setMinV] = useState(50); const minRef = useRef(50); minRef.current = min;
  const [loadingMin, setLoadingMin] = useState(false);
  // Cards or list. The same queue either way; the list just loads more of it at once. The choice is remembered on this device.
  const [view, setView] = useState<View>('cards'); const viewRef = useRef<View>('cards');
  const list = view === 'list';
  const deckUrl = () => `/me/discover?limit=${viewRef.current === 'list' ? LIST_MAX : 10}${minRef.current > 50 ? `&min=${minRef.current}` : ''}`;
  const reload = useCallback(async () => {
    const d = await get<Deck>(deckUrl());
    if (d.ok) { seen.current = new Set(d.data.jobs.map((j) => j.id)); setCards(d.data.jobs); setRemaining(d.data.remaining); }
  }, []);
  const commitMin = useCallback(async (x: number) => {
    if (x === minRef.current) return; minRef.current = x; setMin(x); setAsk(false); setLoadingMin(true); await reload(); setLoadingMin(false);
  }, [reload]);

  const refill = useCallback(async (left: DeckJob[]) => {
    if (guest || left.length > (viewRef.current === 'list' ? 20 : 3)) return;
    const r = await get<Deck>(deckUrl());
    if (!r.ok) return;
    const fresh = r.data.jobs.filter((j) => !seen.current.has(j.id) && j.id !== pending.current?.job.id);
    fresh.forEach((j) => seen.current.add(j.id));
    setRemaining(r.data.remaining);
    if (fresh.length) setCards((c) => [...c, ...fresh]);
  }, [guest]);
  const show = useCallback((v: View) => {
    viewRef.current = v; setView(v); setAsk(false); setBack(null);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode: the choice just is not remembered */ }
    if (v === 'list') refill(cardsRef.current);
  }, [refill]);
  useEffect(() => { if (home || guest) return; try { if (localStorage.getItem(VIEW_KEY) === 'list') show('list'); } catch { /* as above */ } }, [home, guest, show]);
  const refreshTaste = useCallback(async () => { const r = await get<Taste>('/me/discover/preferences'); if (r.ok) setTaste(r.data); }, []);

  const commitLike = useCallback(async (job: DeckJob) => {
    pending.current = null;
    const r = await post('/me/discover/swipe', { jobId: job.id, action: 'like' });
    if (!r.ok) { setErr(r.error === 'resume_required' ? t('Upload a CV to apply with a swipe.') : t('Could not apply. Please try again.')); setCards((c) => [job, ...c]); }
    refreshTaste();
  }, [t, refreshTaste]);

  const applyAll = useCallback(async () => {
    if (!hasCv) { setNeedCv(true); setAsk(false); return; }
    setAuto('busy'); setAsk(false); setErr(''); setToast(null);
    if (pending.current) { clearTimeout(pending.current.timer); await commitLike(pending.current.job); }
    const r = await post<{ applied: string[]; count: number }>('/me/discover/auto-apply', { min: minRef.current > 50 ? minRef.current : 0 });
    if (!r.ok) { setAuto('idle'); setErr(r.error === 'resume_required' ? t('Upload a CV to apply with a swipe.') : t('Could not apply. Please try again.')); return; }
    // Every applied card in the stack swipes right, one after another.
    const ids = new Set(r.data.applied); const stack = cardsRef.current.filter((j) => ids.has(j.id));
    if (viewRef.current === 'list') setCards((c) => c.filter((x) => !ids.has(x.id)));
    else for (const j of stack) {
      setFly({ id: j.id, dir: 1 }); await new Promise((x) => setTimeout(x, 280));
      setFly(null); setCards((c) => c.filter((x) => x.id !== j.id)); await new Promise((x) => setTimeout(x, 90));
    }
    setAuto('idle'); refreshTaste();
    // Anything still in the queue at this level is said out loud, never just slipped back into the stack.
    const d = await get<Deck>(deckUrl());
    const more = d.ok ? d.data.jobs.length + d.data.remaining : 0;
    if (d.ok) { seen.current = new Set(d.data.jobs.map((j) => j.id)); setCards(d.data.jobs); setRemaining(d.data.remaining); }
    setToast({ id: Date.now(), kind: 'auto', job: stack[0] ?? cardsRef.current[0], left: UNDO_MS, n: r.data.count, more });
  }, [hasCv, commitLike, refreshTaste, t, reload]);

  // If the page closes during the undo window, send the application anyway.
  useEffect(() => {
    const flush = () => { const p = pending.current; if (!p) return; clearTimeout(p.timer); navigator.sendBeacon?.('/api/me/discover/swipe', new Blob([JSON.stringify({ jobId: p.job.id, action: 'like' })], { type: 'application/json' })); pending.current = null; };
    window.addEventListener('pagehide', flush);
    return () => { window.removeEventListener('pagehide', flush); };
  }, []);

  const decide = useCallback((dir: 1 | -1, pick?: DeckJob) => {
    const job = pick ?? cards[0]; if (!job || fly) return;
    const at = cards.findIndex((x) => x.id === job.id);
    if (dir === 1 && guest) { setJoin(true); return; }
    if (dir === 1 && !hasCv) { setNeedCv(true); return; }
    setErr('');
    setFly({ id: job.id, dir });
    // Let the card fly before it leaves the stack.
    setTimeout(() => {
      setFly(null);
      setCards((c) => { const left = c.filter((x) => x.id !== job.id); refill(left); return left; });
    }, 320);
    if (pending.current) { clearTimeout(pending.current.timer); commitLike(pending.current.job); }
    const id = Date.now();
    if (dir === 1) {
      pending.current = { job, timer: setTimeout(() => commitLike(job), UNDO_MS) };
      setToast({ id, kind: 'like', job, at, left: UNDO_MS });
    } else {
      if (!guest) post('/me/discover/swipe', { jobId: job.id, action: 'pass' }).then(refreshTaste);
      setToast({ id, kind: 'pass', job, at, left: UNDO_MS });
    }
  }, [cards, fly, hasCv, guest, refill, commitLike, refreshTaste]);

  const undo = useCallback(async () => {
    if (!toast || toast.kind === 'auto') return;
    if (toast.kind === 'like') { if (pending.current?.job.id === toast.job.id) { clearTimeout(pending.current.timer); pending.current = null; } }
    else if (!guest) { await post('/me/discover/undo', { jobId: toast.job.id }); refreshTaste(); }
    setBack({ id: toast.job.id, dir: toast.kind === 'like' ? 1 : -1 });
    setCards((c) => { const rest = c.filter((x) => x.id !== toast.job.id); rest.splice(viewRef.current === 'list' ? toast.at ?? 0 : 0, 0, toast.job); return rest; });
    setToast(null);
  }, [toast, guest, refreshTaste]);

  useEffect(() => { if (!toast) return; const h = setTimeout(() => setToast((x) => (x?.id === toast.id ? null : x)), UNDO_MS); return () => clearTimeout(h); }, [toast]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      // On the home page a stray arrow key must not apply to a job: only listen while the deck has focus.
      if (home && !(e.target as HTMLElement)?.closest?.('.dsc')) return;
      // In the list no role is "on top", so an arrow key must not apply to one.
      if (!list && e.key === 'ArrowRight') { e.preventDefault(); decide(1); }
      if (!list && e.key === 'ArrowLeft') { e.preventDefault(); decide(-1); }
      if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [decide, undo, home, list]);

  // Keeps the Discover badge in the dashboard's side menu in step with the deck. A filtered deck is not the whole queue, so it is left out.
  const queue = remaining + cards.length;
  useEffect(() => { if (!home && !guest && min <= 50 && !loadingMin) window.dispatchEvent(new CustomEvent('kc:queue', { detail: queue })); }, [queue, home, guest, min, loadingMin]);

  const resetTaste = async () => { if (!confirmReset(t)) return; await post('/me/discover/preferences/reset'); setTaste({ swipes: 0, likes: 0, passes: 0, likesMost: [], passesMost: [] }); seen.current.clear(); const r = await get<Deck>('/me/discover?limit=10'); if (r.ok) { r.data.jobs.forEach((j) => seen.current.add(j.id)); setCards(r.data.jobs); setRemaining(r.data.remaining); } };

  const minSlider = (!home && !guest) ? <div className={`dsc-min${loadingMin ? ' busy' : ''}`}>
    <div className="dsc-min-h"><b>{t('Minimum match')}</b><span className="num">{minV <= 50 ? t('Any match') : `${minV}%+`}</span></div>
    <input className="kc-range" type="range" min={50} max={95} step={5} value={minV} aria-label={t('Minimum match')} aria-valuetext={minV <= 50 ? t('Any match') : `${minV}%`}
      style={{ ['--v' as string]: `${((minV - 50) / 45) * 100}%` }} onChange={(e) => setMinV(+e.target.value)}
      onPointerUp={(e) => commitMin(+(e.target as HTMLInputElement).value)} onKeyUp={(e) => commitMin(+(e.target as HTMLInputElement).value)} />
    <div className="dsc-min-t num" aria-hidden="true">{[50, 60, 70, 80, 90].map((x) => <span key={x} style={{ insetInlineStart: `calc(10px + (100% - 20px) * ${(x - 50) / 45})` }}>{x === 50 ? t('Any') : `${x}%`}</span>)}</div>
  </div> : null;
  const allN = Math.min(25, remaining + cards.length);
  const allBlock = (cls: string) => (!home && !guest && cards.length > 0) ? <div className={cls}>
    {!ask ? <button type="button" className={`btn dsc-all-b${auto === 'busy' ? ' is-busy' : ''}`} onClick={() => setAsk(true)} disabled={auto === 'busy'}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M4 12.5l4 4L16 8.5M10 16.5l1.5 1.5L20 8.5" /></svg>{auto === 'busy' ? t('Applying…') : `${t('Apply to all')} ${allN}`}</button>
      : <div className="dsc-ask" role="group" aria-label={t('Apply to all')}><span>{t('Apply with your CV to')} <b className="num">{allN}</b> {t(allN === 1 ? 'role' : 'roles')}?</span>
        <span className="dsc-ask-b"><button type="button" className="btn btn-g btn-sm" onClick={applyAll}>{t('Yes, apply')}</button><button type="button" className="btn btn-o btn-sm" onClick={() => setAsk(false)}>{t('Cancel')}</button></span></div>}
  </div> : null;
  const empty = <div className="dsc-empty"><span className="dsc-empty-orb" aria-hidden />
    <h3>{t("You're all caught up")}</h3><p>{t('New roles arrive every day. We will line up the best ones for you.')}</p>
    <Link className="btn btn-g btn-sm" href="/jobs">{t('Browse all jobs')}</Link>{!home && !guest && <Link className="linkish small" href="/dashboard/profile">{t('Change your job areas or countries')}</Link>}</div>;
  return <div className={home ? 'dsc dsc-home' : list ? 'dsc is-list' : 'dsc'}>
    <div className="dsc-stage">
      {!home && !guest && <div className="dsc-view" role="group" aria-label={t('View')}>
        <button type="button" aria-pressed={!list} onClick={() => show('cards')}><svg viewBox="0 0 24 24" aria-hidden><rect x="7" y="4" width="13" height="16" rx="2.5" /><path d="M4 7v10" /></svg>{t('Cards')}</button>
        <button type="button" aria-pressed={list} onClick={() => show('list')}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>{t('List')}</button>
      </div>}
      {list ? <>
        {cards.length ? <ul className="dsc-list">{cards.map((j) => <ListRow key={j.id} job={j} t={t} locale={locale} fly={fly?.id === j.id ? fly.dir : 0} onDecide={decide} />)}</ul> : <div className="dsc-none">{empty}</div>}
      </> : <>
      <div className="dsc-deck" aria-live="polite">
        {cards.slice(0, 3).map((j, i) => <SwipeCard key={j.id} job={j} depth={i} t={t} locale={locale} fly={fly?.id === j.id ? fly.dir : 0} enter={back?.id === j.id ? back.dir : 0} onDecide={decide} guest={guest} />).reverse()}
        {!cards.length && empty}
      </div>
      <div className="dsc-ctl" dir="ltr">
        <button type="button" className="dsc-b pass" onClick={() => decide(-1)} disabled={!cards.length} aria-label={t('Pass')}><svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <button type="button" className="dsc-b undo" onClick={undo} disabled={!toast || toast.kind === 'auto'} aria-label={t('Undo')}><svg viewBox="0 0 24 24" aria-hidden><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></svg></button>
        <button type="button" className="dsc-b like" onClick={() => decide(1)} disabled={!cards.length} aria-label={t('Apply')}><svg viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></button>
      </div>
      <p className="dsc-hint">{t(home ? 'Swipe right to apply, left to pass.' : 'Swipe right to apply with your CV, left to pass. Arrow keys work too.')}</p>
      </>}
      <div className="dsc-mob">{minSlider}{allBlock('dsc-all dsc-all-m')}</div>
      {err && <p className="form-err" role="alert" style={{ textAlign: 'center' }}>{err} {!hasCv && <Link href="/upload-cv?next=/dashboard/discover">{t('Upload CV')}</Link>}</p>}
    </div>

    {!home && <aside className="dsc-side">
      {!guest && (cards.length > 0 || min > 50) && <div className="d-card dsc-allc">
        <b>{t('Apply to all your matches')}</b>
        <p className="small muted">{t('Sends your CV to every role in your queue, like swiping right on each one.')}</p>
        {minSlider}
        {allBlock('dsc-all dsc-all-d')}
        {!cards.length && <p className="small muted">{t('No roles at this match level yet. Lower the slider to see more.')}</p>}
      </div>}
      <div className="d-card">
        <div className="d-h"><h2>{t('What we have learned')}</h2></div>
        {taste.swipes < 3 ? <p className="small muted">{t('Swipe a few jobs and we will learn what you like. Your matches get sharper with every swipe.')}</p> : <>
          <div className="dsc-stats num"><div><b>{taste.likes}</b><span>{t('Applied')}</span></div><div><b>{taste.passes}</b><span>{t('Passed')}</span></div><div><b>{remaining + cards.length}</b><span>{t('In your queue')}</span></div></div>
          {taste.likesMost.length > 0 && <><h4 className="dsc-h4">{t('More of')}</h4><div className="dsc-chips">{taste.likesMost.map((x) => <span key={x.kind + x.value} className="chip up">{tasteText(x, t)}</span>)}</div></>}
          {taste.passesMost.length > 0 && <><h4 className="dsc-h4">{t('Less of')}</h4><div className="dsc-chips">{taste.passesMost.map((x) => <span key={x.kind + x.value} className="chip down">{tasteText(x, t)}</span>)}</div></>}
          <button type="button" className="linkish small" style={{ marginTop: 14 }} onClick={resetTaste}>{t('Start over')}</button>
        </>}
      </div>
      <div className="d-card dsc-how"><b>{t('How a right swipe works')}</b>
        <p className="small">{t('Jobs posted on Khaleej: your CV goes to the employer straight away.')}</p>
        <p className="small">{t('Jobs from other sites: our team applies for you with your CV and keeps you updated.')}</p>
        <p className="small muted">{t('You have 5 seconds to undo. Track everything in My Dashboard.')}</p>
      </div>
    </aside>}

    {toast && <div className={`dsc-toast ${toast.kind === 'auto' ? 'like' : toast.kind}`} role="status" key={toast.id}>
      {toast.kind === 'auto' ? <><span>✓ {t('Applied to')} {toast.n} {t(toast.n === 1 ? 'role' : 'roles')}{toast.more ? <> · {toast.more} {t('more in your queue')}{min > 50 ? ` (${min}%+)` : ''}</> : null}</span><Link href="/dashboard">{t('Track them')}</Link></>
        : <><span>{toast.kind === 'like' ? t(`Applying to ${toast.job.title}`) : t(`Passed on ${toast.job.title}`)}</span><button type="button" onClick={undo}>{t('Undo')}</button></>}<i style={{ animationDuration: `${UNDO_MS}ms` }} />
    </div>}

    {join && <div className="dsc-modal" role="dialog" aria-modal="true" aria-labelledby="dscjoin"><div className="d-card">
      <h2 id="dscjoin">{t('Join to apply with a swipe')}</h2>
      <p className="small" style={{ margin: '10px 0 18px' }}>{t('Create a free account and add your CV once. After that, a right swipe applies for you.')}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><Link className="btn btn-g btn-sm" href="/sign-up?next=/dashboard/discover">{t('Create an account')}</Link><Link className="btn btn-o btn-sm" href="/sign-in?next=/dashboard/discover">{t('Sign in')}</Link><button type="button" className="btn btn-o btn-sm" onClick={() => setJoin(false)}>{t('Keep browsing')}</button></div>
    </div></div>}
    {needCv && <div className="dsc-modal" role="dialog" aria-modal="true" aria-labelledby="needcv"><div className="d-card">
      <h2 id="needcv">{t('Add your CV to apply with a swipe')}</h2>
      <p className="small" style={{ margin: '10px 0 18px' }}>{t('A right swipe sends your CV. Upload one now; it takes a minute and we keep it private.')}</p>
      <div style={{ display: 'flex', gap: 10 }}><Link className="btn btn-g btn-sm" href="/upload-cv?next=/dashboard/discover">{t('Upload CV')}</Link><button type="button" className="btn btn-o btn-sm" onClick={() => setNeedCv(false)}>{t('Not now')}</button></div>
    </div></div>}
  </div>;
}

function confirmReset(t: (s: string) => string) { return window.confirm(t('Forget what you have swiped? Your applications stay.')); }

/** One role in the list view: the same choices as a swipe, as buttons. */
function ListRow({ job, t, locale, fly, onDecide }: { job: DeckJob; t: (s: string) => string; locale: string; fly: 0 | 1 | -1; onDecide: (d: 1 | -1, job: DeckJob) => void }) {
  const title = locale === 'ar' && job.titleAr ? job.titleAr : job.title;
  const place = [job.city && t(job.city), job.country && t(COUNTRY_LABEL[job.country])].filter(Boolean).join(', ') + (job.remote ? ` · ${t('Remote')}` : '');
  return <li className={fly ? 'go' : undefined}>
    <Mark j={job} t={t} />
    <div className="dsc-li">
      <Link href={`/jobs/${encodeURIComponent(job.id)}`}><b>{title}</b></Link>
      <span>{[job.employer, place].filter(Boolean).join(' · ')}</span>
      <small>{[job.level && t(LEVEL_LABEL[job.level] ?? job.level), job.employmentType && t(TYPE_LABEL[job.employmentType] ?? job.employmentType)].filter(Boolean).join(' · ')}{(job.level || job.employmentType) && ' · '}<span className="num">{band(job) ?? t('Salary on request')}</span></small>
    </div>
    {job.match > 0 && <span className="dsc-lm num" title={t('How well this matches you')}>{job.match}%</span>}
    <div className="dsc-lb">
      <button type="button" className="btn btn-o btn-sm" onClick={() => onDecide(-1, job)} aria-label={`${t('Pass')}: ${title}`}>{t('Pass')}</button>
      <button type="button" className="btn btn-g btn-sm" onClick={() => onDecide(1, job)} aria-label={`${t('Apply')}: ${title}`}>{t('Apply')}</button>
    </div>
  </li>;
}

// Each card gets its own slight tilt and offset while it waits in the stack, so the deck looks hand-dealt.
function lean(id: string) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { r: 2 + (h % 30) / 10, s: h % 2 ? 1 : -1, x: 6 + ((h >> 5) % 10) }; }

function SwipeCard({ job, depth, t, locale, fly, enter, onDecide, guest }: { job: DeckJob; depth: number; t: (s: string) => string; locale: string; fly: 0 | 1 | -1; enter: 0 | 1 | -1; onDecide: (d: 1 | -1) => void; guest?: boolean }) {
  const [arriving, setArriving] = useState(enter !== 0);
  useEffect(() => { if (!arriving) return; const id = requestAnimationFrame(() => requestAnimationFrame(() => setArriving(false))); return () => cancelAnimationFrame(id); }, [arriving]);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x0: number; y0: number; t0: number; id: number; side?: boolean } | null>(null); // side: set once the drag has a direction
  const [dx, setDx] = useState(0); const [dy, setDy] = useState(0); const [dragging, setDragging] = useState(false);
  const top = depth === 0;

  const onDown = (e: React.PointerEvent) => {
    if (!top || (e.target as HTMLElement).closest('a,button')) return;
    drag.current = { x0: e.clientX, y0: e.clientY, t0: performance.now(), id: e.pointerId };
    ref.current?.setPointerCapture(e.pointerId); setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => { const d = drag.current; if (!d || d.id !== e.pointerId) return;
    const x = e.clientX - d.x0, y = e.clientY - d.y0;
    // The first few pixels decide what this is. Mostly up or down is scrolling, so the card stays put.
    if (d.side === undefined) { if (Math.hypot(x, y) < 8) return; d.side = Math.abs(x) > Math.abs(y); }
    if (d.side) { setDx(x); setDy(y * 0.35); }
  };
  // A phone that starts scrolling the page cancels the touch. That is never a choice, and its position reads as 0.
  const letGo = () => { drag.current = null; setDragging(false); setDx(0); setDy(0); };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; letGo();
    const x = e.clientX - d.x0, v = x / Math.max(1, performance.now() - d.t0); // px per ms
    if (!d.side || Math.abs(x) <= Math.abs(e.clientY - d.y0)) return;
    if (Math.abs(x) > THRESHOLD || (Math.abs(v) > 0.65 && Math.abs(x) > FLICK)) onDecide(x > 0 ? 1 : -1);
  };

  const p = Math.max(-1, Math.min(1, dx / THRESHOLD));
  const tilt = lean(job.id);
  const style: React.CSSProperties = fly
    ? { transform: `translate(${fly * 140}%, -4%) rotate(${fly * 22}deg)`, opacity: 0, transition: 'transform .34s cubic-bezier(.4,0,.6,1), opacity .34s' }
    : arriving ? { transform: `translate(${enter * 140}%, -4%) rotate(${enter * 22}deg)`, opacity: 0, transition: 'none' }
    : top
      ? { transform: `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`, transition: dragging ? 'none' : 'transform .45s cubic-bezier(.2,1.3,.4,1)' }
      : { transform: `translate(${tilt.s * tilt.x * depth}px, ${depth * 22}px) rotate(${tilt.s * tilt.r * depth}deg) scale(${1 - depth * 0.045})`, opacity: depth > 1 ? 0.7 : 0.95 };
  const glow = fly ? fly : p;
  const desc = locale === 'ar' && job.descriptionAr ? job.descriptionAr : job.description;
  const title = locale === 'ar' && job.titleAr ? job.titleAr : job.title;
  return <div ref={ref} className={`dsc-card${top ? ' top' : ''}${top && dragging ? ' press' : ''}`} style={style} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={letGo} onDragStart={(e) => e.preventDefault()}
    aria-hidden={!top} tabIndex={top ? 0 : -1} aria-label={top ? `${title}, ${job.employer}` : undefined}>
    <span className="dsc-stamp like" style={{ opacity: Math.min(1, Math.max(0, glow) * 1.6) }}>{t('Apply')}</span>
    <span className="dsc-stamp pass" style={{ opacity: Math.min(1, Math.max(0, -glow) * 1.6) }}>{t('Pass')}</span>
    <div className="dsc-top">
      <Mark j={job} t={t} />
      {job.match > 0 && <div className="dsc-ring" style={{ ['--p' as string]: job.match }} title={t('How well this matches you')}><b className="num">{job.match}%</b><small>{t('match')}</small></div>}
      {/* Guests have no profile to score against, so the ring waits for one instead of showing a made-up number. */}
      {!job.match && guest && <div className="dsc-ring lock" title={t('Create your profile to see how well this role fits you')}><b className="num">?%</b><small>{t('match')}</small></div>}
    </div>
    <h3>{title}</h3>
    <p className="dsc-co">{job.employer}</p>
    <div className="dsc-meta">
      <span>{[job.city && t(job.city), job.country && t(COUNTRY_LABEL[job.country])].filter(Boolean).join(', ')}{job.remote ? ` · ${t('Remote')}` : ''}</span>
      {job.level && <span>{t(LEVEL_LABEL[job.level] ?? job.level)}</span>}
      {job.employmentType && <span>{t(TYPE_LABEL[job.employmentType] ?? job.employmentType)}</span>}
      <span className="num">{band(job) ?? t('Salary on request')}</span>
    </div>
    {!job.match && guest && <p className="dsc-fit">{t('Create your profile to see how well this role fits you.')}</p>}
    {job.reasons.length > 0 && <ul className="dsc-why">{job.reasons.map((r) => <li key={r.kind + r.from}>{reasonText(r, t)}</li>)}</ul>}
    <div className="dsc-desc">{desc}</div>
    <div className="dsc-foot">
      <span className={`dsc-via ${job.origin === 'internal' ? 'direct' : 'team'}`}>{job.origin === 'internal' ? t('Applies straight to the employer') : t('Our team applies for you')}</span>
      <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="small">{t('Full details')}</Link>
    </div>
  </div>;
}
