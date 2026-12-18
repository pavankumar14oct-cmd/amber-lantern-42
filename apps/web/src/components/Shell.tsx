'use client';
import { createPortal } from 'react-dom';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { makeT } from '@/lib/t';
import { SERVICES } from '@/lib/services';
import { Burger, Chevron, X } from './icons';

export interface MeLite { role: string; fullName: string | null; email: string }
export function useT() { return makeT(useLocale()); }

// ---------- toast ----------
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [msg, setMsg] = useState(''); const [show, setShow] = useState(false); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((m: string) => { setMsg(t(m)); setShow(true); clearTimeout(timer.current); timer.current = setTimeout(() => setShow(false), 2800); }, [t]);
  return <ToastCtx.Provider value={toast}>{children}<div className={`toast${show ? ' show' : ''}`} role="status">{msg}</div></ToastCtx.Provider>;
}

// ---------- header ----------
export function Header({ me }: { me: MeLite | null }) {
  const t = useT(); const locale = useLocale(); const path = usePathname();
  const [scrolled, setScrolled] = useState(false); const [open, setOpen] = useState(false);
  // Shrinks as soon as the page scrolls, then travels up with the page 1:1 (as if attached to it) until it is gone.
  // Scrolling up brings it back the same way, 1:1 with the page. Never hides while the menu is open or someone is moving through it with the keyboard
  // (a link that was only clicked keeps focus too, and must not hold the header open on the next page).
  const navRef = useRef<HTMLElement>(null); const openRef = useRef(open); openRef.current = open;
  useEffect(() => {
    let last = scrollY, off = 0, ticking = false;
    const set = (v: number, slide: boolean) => { const el = navRef.current; if (!el) return; off = v;
      el.toggleAttribute('data-drag', !slide); el.style.transform = v ? `translateY(${-v}px)` : ''; };
    const f = () => { ticking = false; const el = navRef.current; const y = Math.max(0, scrollY), d = y - last; last = y;
      setScrolled((s) => y > (s ? 2 : 8)); // two thresholds, so resting near the edge cannot flip it back and forth
      if (!el) return; const H = el.offsetHeight + 14;
      if (openRef.current || document.querySelector('#nav :focus-visible')) set(0, true);
      else if (d) { const to = Math.max(0, Math.min(H, y, off + d)); if (to !== off) set(to, d < -400); } }; // a jump (not a scroll) glides instead
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(f); } };
    f(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  const other = locale === 'ar' ? 'en' : 'ar';
  const on = (p: string) => (path === p || path.startsWith(p + '/') ? 'on' : undefined);
  const account = me ? (me.role === 'seeker' ? '/dashboard' : '/staff') : '/sign-in';
  const accountLabel = me ? (me.role === 'seeker' ? 'My Dashboard' : 'Staff console') : 'Sign in';
  return <>
    <header ref={navRef} className={`nav${me ? ' me' : ''}${scrolled ? ' s' : ''}`} id="nav">
      <div className="wrap nav-in">
        <Link href="/" className="logo" aria-label={t('Khaleej Careers home')}><span className="lg-name" aria-hidden="true" /></Link>
        <nav className="links" aria-label={t('Primary')}>
          <Link href="/jobs" className={on('/jobs')}>{t('Find Jobs')}</Link>
          <div className="dd"><Link href="/solutions" className={on('/solutions')} aria-haspopup="true" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{t('Career Solutions')} <Chevron /></Link>
            <div className="mega" id="mega">
              {SERVICES.map((s) => <Link key={s.id} href={`/solutions/${s.id}`}><b>{t(s.n)}<span className="num">${s.price.toLocaleString()}</span></b><small>{t(s.sub)}</small></Link>)}
              <Link href="/solutions" className="all">{t('Compare all five services')} <span>{t('→')}</span></Link>
            </div>
          </div>
          <Link href="/companies" className={on('/companies')}>{t('Companies')}</Link>
          <Link href="/career-advice" className={on('/career-advice')}>{t('Career Advice')}</Link>
          <Link href="/employers" className={on('/employers')}>{t('For Employers')}</Link>
        </nav>
        <div className="nav-r">
          <Link href={path} locale={other} className="lang" lang={other}>{other === 'ar' ? 'العربية' : 'English'}</Link>
          <Link href={account} className="si">{t(accountLabel)}</Link>
          {!me && <Link href="/upload-cv" className="btn btn-g btn-sm">{t('Upload CV')}</Link>}
          <button className="burger" aria-label={t('Open menu')} onClick={() => setOpen(true)}><Burger /></button>
        </div>
      </div>
    </header>
    <div className={`mnav${open ? ' open' : ''}`} aria-hidden={!open}>
      <div className="top"><span className="lg-name" role="img" aria-label={t('Khaleej Careers')} /><button className="x" aria-label={t('Close menu')} onClick={() => setOpen(false)}><X /></button></div>
      <Link href="/">{t('Home')}</Link><Link href="/jobs">{t('Find Jobs')}</Link><Link href="/solutions">{t('Career Solutions')}</Link>
      {SERVICES.map((s) => <Link key={s.id} className="sub" href={`/solutions/${s.id}`}>{t(s.n)}</Link>)}
      <Link href="/companies">{t('Companies')}</Link><Link href="/career-advice">{t('Career Advice')}</Link><Link href="/employers">{t('For Employers')}</Link>
      <Link href={account}>{t(accountLabel)}</Link><Link href="/about">{t('About')}</Link><Link href="/contact">{t('Contact')}</Link>
      <Link href={path} locale={other} className="lang lang-m" lang={other}>{other === 'ar' ? 'العربية' : 'English'}</Link>
      {!me && <Link href="/upload-cv" className="btn btn-g" style={{ marginTop: 18, border: 0, fontSize: 16 }}>{t('Upload CV')}</Link>}
    </div>
  </>;
}

// ---------- reveal-on-scroll and page body classes ----------
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.remove('pre'); en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll<HTMLElement>('.rv').forEach((el, i) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pre'); el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); } });
    document.querySelectorAll<HTMLElement>('.rvs').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * 0.9) { el.classList.add('pend'); io.observe(el); } });
    return () => io.disconnect();
  }, [path]);
  return null;
}
export function BodyClass({ name }: { name: string }) {
  useEffect(() => { document.body.classList.add(name); return () => document.body.classList.remove(name); }, [name]);
  return null;
}

// ---------- side drawer ----------
export function Drawer({ open, onClose, title, sub, children, footer }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode; footer?: ReactNode }) {
  const t = useT();
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', k); };
  }, [open, onClose]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  // Portalled to <body>: a drawer opened from inside an animated row would otherwise be trapped in its stacking context.
  return createPortal(<>
    <div className={`scrim${open ? ' on' : ''}`} onClick={onClose} />
    <aside className={`drawer${open ? ' on' : ''}`} role="dialog" aria-modal="true" aria-labelledby="drT" aria-hidden={!open}>
      {open && <>
        <div className="dr-h"><div><h3 id="drT">{title}</h3>{sub && <p>{sub}</p>}</div><button className="x" aria-label={t('Close')} onClick={onClose}><X /></button></div>
        {children}
        {footer && <div className="dr-f">{footer}</div>}
      </>}
    </aside>
  </>, document.body);
}

export function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const t = useT(); const toast = useToast();
  return <button type="button" className={className} onClick={() => navigator.clipboard?.writeText(text).then(() => toast('Copied'), () => toast('Selected. Press Ctrl+C to copy'))}>{t('Copy')}</button>;
}
