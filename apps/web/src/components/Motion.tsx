'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from '@/i18n/navigation';

/** Cards that pick up a soft light under the pointer. Kept to a few calm surfaces so the site stays uncluttered. */
const SPOT = '.jrow, .d-card:not(.dsc-teaser), .d-rec, .svc, .ksec .card, .dsc-b, .au-google';

/**
 * Site-wide signature motion: a hairline reading-progress bar, a pointer spotlight on cards, and nothing else.
 * Everything respects "reduce motion" and is pure CSS variables, so it costs no re-renders.
 */
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = root.scrollHeight - innerHeight;
        root.style.setProperty('--kc-progress', String(max > 200 ? Math.min(1, scrollY / max) : 0));
      });
    };
    const onMove = (e: PointerEvent) => {
      if (reduce || e.pointerType !== 'mouse') return;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(SPOT);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('pointermove', onMove, { passive: true });
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, [path]);
  return <div className="kc-progress" aria-hidden />;
}

/** A number that counts up once when it scrolls into view. Renders the final value on the server and without JS. */
function useCountUp<T extends Element>(value: number) {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setShown(0);
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = Math.min(1400, 500 + value * 12);
      const step = (t: number) => { const k = Math.min(1, (t - t0) / dur); setShown(value * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return [ref, shown] as const;
}
export function CountUp({ value, suffix = '', className = 'num' }: { value: number; suffix?: string; className?: string }) {
  const [ref, shown] = useCountUp<HTMLElement>(value);
  return <b ref={ref} className={className}>{Math.round(shown)}{suffix}</b>;
}
/** Profile strength on Overview: the ring fills together with its number. */
export function StrengthRing({ pct }: { pct: number }) {
  const [ref, shown] = useCountUp<HTMLDivElement>(pct);
  return <div className="dx-ring" ref={ref}><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" /><circle className="v" cx="60" cy="60" r="52" pathLength={100} strokeDasharray={`${shown} 100`} /></svg><b className="num">{Math.round(shown)}%</b></div>;
}
/** The same in the side menu: label, number and bar. */
export function StrengthBar({ pct, label }: { pct: number; label: string }) {
  const [ref, shown] = useCountUp<HTMLSpanElement>(pct);
  return <><span ref={ref}><b>{label}</b><b className="num">{Math.round(shown)}%</b></span><i><i style={{ width: `${shown}%` }} /></i></>;
}
