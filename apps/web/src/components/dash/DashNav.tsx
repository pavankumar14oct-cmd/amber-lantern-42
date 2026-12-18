'use client';
import { StrengthBar } from '../Motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { makeT } from '@/lib/t';

const I = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
export const ICON = {
  home: I(<><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>),
  discover: I(<><rect x="8" y="4" width="12" height="16" rx="2.5" /><path d="M5 7.5v9M11.5 12.2l1.8 1.8 3.4-3.6" /></>),
  profile: I(<><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6" /></>),
  cv: I(<><path d="M13 3.5H7A1.5 1.5 0 005.5 5v14A1.5 1.5 0 007 20.5h10a1.5 1.5 0 001.5-1.5V9z" /><path d="M13 3.5V9h5.5M9 13h6M9 16.5h4" /></>),
  nav: I(<><circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>),
  orders: I(<><path d="M5.5 8h13l-.8 11a1.5 1.5 0 01-1.5 1.4H7.8A1.5 1.5 0 016.3 19z" /><path d="M9 10.5V7a3 3 0 016 0v3.5" /></>),
  settings: I(<><path d="M4 7h9M18 7h2M4 17h2M11 17h9" /><circle cx="15.5" cy="7" r="2.5" /><circle cx="8.5" cy="17" r="2.5" /></>),
  lang: I(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.5 3.8 5.3 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.3-3.8-8.5s1.2-6 3.8-8.5z" /></>),
  more: I(<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />),
  out: I(<path d="M10 4.5H6.5A1.5 1.5 0 005 6v12a1.5 1.5 0 001.5 1.5H10M15 8l4 4-4 4M19 12H10" />),
};
type Item = { href: string; label: string; short?: string; icon: keyof typeof ICON };
export const ITEMS: Item[] = [
  { href: '/dashboard', label: 'Overview', icon: 'home' },
  { href: '/dashboard/discover', label: 'Discover', icon: 'discover' },
  { href: '/dashboard/profile', label: 'Profile & CVs', short: 'Profile', icon: 'profile' },
  { href: '/dashboard/cv-tools', label: 'AI CV tools', short: 'CV tools', icon: 'cv' },
  { href: '/dashboard/navigator', label: 'Career Navigator', icon: 'nav' },
  { href: '/dashboard/orders', label: 'Orders & services', icon: 'orders' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'settings' },
];
// Upload CV is part of Profile & CVs.
const isOn = (path: string, href: string) => (href === '/dashboard' ? path === href : path === href || path.startsWith(`${href}/`) || (href === '/dashboard/profile' && path === '/upload-cv'));
const signOut = async () => { await fetch('/api/auth/logout', { method: 'POST' }); location.href = '/'; };

export interface DashInfo { name: string; email: string; queue: number; todo: string[]; pct: number }

/** The dashboard has no site header, so the logo and language switch live here. Desktop: the green side menu, fixed in place while the content scrolls.
    Phones and small tablets: a slim logo row and a tab bar at the bottom. All of it lives in the layout, so it never reloads between pages. */
export function DashNav({ name, email, queue, todo, pct }: DashInfo) {
  const locale = useLocale(); const t = makeT(locale); const path = usePathname();
  const [waiting, setWaiting] = useState(queue); const [more, setMore] = useState(false); const bar = useRef<HTMLElement>(null);
  useEffect(() => setWaiting(queue), [queue]);
  useEffect(() => { const on = (e: Event) => setWaiting((e as CustomEvent<number>).detail); addEventListener('kc:queue', on); return () => removeEventListener('kc:queue', on); }, []);
  useEffect(() => setMore(false), [path]);
  useEffect(() => {
    if (!more) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false);
    const out = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setMore(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', out);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out); };
  }, [more]);
  const badge = (href: string) => {
    const n = href === '/dashboard/discover' ? waiting : href === '/dashboard/profile' ? todo.length : 0;
    return n > 0 ? <i className={`dx-badge num${href === '/dashboard/profile' ? ' need' : ''}`}>{n > 99 ? '99+' : n}</i> : null;
  };
  const link = (i: Item, short = false) => <Link key={i.href} href={i.href} aria-current={isOn(path, i.href) ? 'page' : undefined}><span className="dx-ic">{ICON[i.icon]}{short && badge(i.href)}</span><span>{t(short ? i.short ?? i.label : i.label)}</span>{!short && badge(i.href)}</Link>;
  const tabs = ITEMS.slice(0, 4), rest = ITEMS.slice(4);
  const next = todo[0];
  const other = locale === 'ar' ? 'en' : 'ar';
  const logo = <Link href="/" className="dx-logo" aria-label={t('Khaleej Careers home')}><span className="lg-name" aria-hidden="true" /></Link>;
  const lang = (icon: boolean) => <Link href={path} locale={other} className="dx-lang" lang={other}>{icon && ICON.lang}{other === 'ar' ? 'العربية' : 'English'}</Link>;
  return <>
    <div className="dx-top">{logo}{lang(false)}</div>
    <aside className="dx-side">
      {logo}
      <nav aria-label={t('Dashboard')}>{ITEMS.map((i) => link(i))}</nav>
      <div className="dx-foot">
        <Link className="dx-str" href={next === 'Upload your CV' ? '/upload-cv' : '/dashboard/profile'}>
          <StrengthBar pct={pct} label={t('Profile strength')} />
          <small>{t(next ?? 'Your profile is complete.')}</small>
        </Link>
        {lang(true)}
        <div className="dx-me">
          <span className="dx-av" aria-hidden="true">{(name || email).slice(0, 1).toUpperCase()}</span>
          <span className="dx-who"><b>{name || t('My Dashboard')}</b><small dir="ltr">{email}</small></span>
          <button type="button" onClick={signOut} aria-label={t('Sign out')} title={t('Sign out')}>{ICON.out}</button>
        </div>
      </div>
    </aside>
    <nav className="dx-tabs" aria-label={t('Dashboard')} ref={bar}>
      {more && <div className="dx-more" id="dx-more">{rest.map((i) => link(i))}<button type="button" onClick={signOut}><span className="dx-ic">{ICON.out}</span><span>{t('Sign out')}</span></button></div>}
      {tabs.map((i) => link(i, true))}
      <button type="button" aria-expanded={more} aria-controls="dx-more" className={rest.some((i) => isOn(path, i.href)) ? 'on' : undefined} onClick={() => setMore(!more)}><span className="dx-ic">{ICON.more}</span><span>{t('More')}</span></button>
    </nav>
  </>;
}

/** Plain sign-out button, used by the staff console. */
export function SignOut() {
  const t = makeT(useLocale());
  return <button type="button" className="btn btn-o btn-sm" onClick={signOut}>{t('Sign out')}</button>;
}
