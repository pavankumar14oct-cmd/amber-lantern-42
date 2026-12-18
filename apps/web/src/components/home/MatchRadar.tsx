'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { makeT } from '@/lib/t';

/**
 * Homepage "match score" section: an example profile in the centre, roles scoring 80+ around it,
 * a slider that raises the bar (roles below it drift away) and an auto-apply that applies to what is left.
 * Plays by itself when scrolled into view; touching the slider or the button hands control to the visitor.
 * The profile and roles are examples.
 */
const ROLES: [string, string, number][] = [
  ['Finance Manager', 'Dubai', 97], ['Financial Controller', 'Doha', 93], ['FP&A Lead', 'Riyadh', 84], ['Treasury Manager', 'Dubai', 91], ['Head of Finance', 'Muscat', 88],
  ['Audit Manager', 'Manama', 82], ['Tax Manager', 'Kuwait City', 95], ['Cost Controller', 'Abu Dhabi', 86], ['Credit Manager', 'Doha', 81], ['Senior Accountant', 'Abu Dhabi', 92],
];
// Inner ring (first 5) and outer ring (last 5), interleaved so no two roles overlap. Angles in degrees, 0 = right, clockwise.
const SPOT = [-90, -18, 54, 126, 198, -54, 18, 90, 162, 234].map((a, i) => {
  const r = i < 5 ? 30 : 42; const rad = (a * Math.PI) / 180;
  return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
});
const MIN = 80, MAX = 95;

export function MatchRadar({ signedIn }: { signedIn: boolean }) {
  const t = makeT(useLocale());
  const [bar, setBar] = useState(MIN);
  const [applied, setApplied] = useState(0); // how many of the remaining roles show as applied
  const [busy, setBusy] = useState(false);
  const live = useRef(true); const stage = useRef<HTMLDivElement>(null); const barRef = useRef(bar); barRef.current = bar;
  const left = ROLES.map(([, , s], i) => ({ s, i })).filter((r) => r.s >= bar).sort((a, b) => b.s - a.s);

  const glide = (to: number, ms = 700) => new Promise<void>((res) => {
    const from = barRef.current, t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; setBar(Math.round(from + (to - from) * e)); if (k < 1 && live.current) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  const applyAll = async (n: number) => { setBusy(true); setApplied(0); for (let k = 1; k <= n; k++) { await wait(420); setApplied(k); } await wait(250); setBusy(false); };

  useEffect(() => {
    const el = stage.current; if (!el) return;
    live.current = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { live.current = false; setBar(85); return; }
    let seen = false, onScreen = false, alive = true;
    const pause = async (ms: number) => { const end = performance.now() + ms; while (alive && live.current && performance.now() < end) { await wait(onScreen ? 100 : 400); } };
    const loop = async () => {
      while (alive && live.current) {
        setApplied(0); setBar(MIN); await pause(1800); if (!live.current) return;
        await glide(85); await pause(1900); if (!live.current) return;
        await glide(90); await pause(1700); if (!live.current) return;
        const n = ROLES.filter(([, , s]) => s >= 90).length; await applyAll(n); await pause(2600);
      }
    };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !seen) { seen = true; loop(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { alive = false; live.current = false; io.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const takeOver = () => { live.current = false; };
  const n = left.length;
  return <section className="wrap ksec" id="match"><div className="mr">
    <div className="mr-t">
      <p className="kpr-k">{t('Match score')}</p>
      <h2>{t('Only the roles')}<br /><span>{t('worth your time.')}</span></h2>
      <p>{t('Tell us your field, level and where you want to work. Every new role is scored against your profile, so you set the bar and skip the rest.')}</p>
      <Link href={signedIn ? '/jobs?match=85' : '/sign-up?next=/upload-cv'} className="kpr-cta">{t(signedIn ? 'See my matches' : 'Create your profile')} <span className="ar">{t('→')}</span></Link>
    </div>
    <div className="mr-v">
      <div className="mr-stage" ref={stage} aria-hidden="true">
        <i className="mr-orbit o1" /><i className="mr-orbit o2" />
        <div className={`mr-me${busy && applied ? ' ping' : ''}`} key={`me${applied}`}><img src="/images/profile-candidate.jpg" alt="" width={120} height={120} /><b>{t('Sara A.')}</b><small>{t('Finance · Senior · UAE')}</small></div>
        {ROLES.map(([title, city, s], i) => {
          const on = s >= bar; const k = left.findIndex((r) => r.i === i); const done = on && k > -1 && k < applied;
          return <div key={title} className={`mr-job${on ? '' : ' off'}${done ? ' ok' : ''}`} style={{ left: `${SPOT[i].x}%`, top: `${SPOT[i].y}%`, ['--i' as string]: i }}>
            <em className="num">{done ? '✓' : s}</em><span><b>{t(title)}</b><small>{t(city)}</small></span>
          </div>;
        })}
      </div>
      <div className="mr-ctl" onPointerDown={takeOver} onKeyDown={takeOver}>
        <label htmlFor="mr-r">{t('Minimum match')} <b className="num">{bar}%+</b></label>
        <input id="mr-r" type="range" min={MIN} max={MAX} step={1} value={bar} style={{ ['--v' as string]: `${((bar - MIN) / (MAX - MIN)) * 100}%` }}
          onChange={(e) => { live.current = false; setApplied(0); setBar(+e.target.value); }} aria-valuetext={`${bar}%`} />
        <div className="mr-foot"><span className="num">{n} {t(n === 1 ? 'role' : 'roles')}</span>
          <button type="button" className={`btn mr-go${busy ? ' is-busy' : ''}${!busy && applied >= n && n ? ' is-done' : ''}`} disabled={busy || !n} style={{ ['--pr' as string]: `${n ? (applied / n) * 100 : 0}%` }}
            onClick={() => { live.current = false; if (applied >= n) setApplied(0); else applyAll(n); }} aria-live="polite">
            <span key={busy ? 'b' : applied >= n && n ? 'd' : 'i'}>{busy ? `${t('Applying')} ${applied}/${n}` : applied >= n && n ? `✓ ${t('Applied to')} ${n} ${t(n === 1 ? 'role' : 'roles')}` : `${t('Auto-apply to')} ${n}`}</span></button></div>
      </div>
      <p className="mr-fine">{t('Example profile and roles.')}</p>
    </div>
  </div></section>;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
