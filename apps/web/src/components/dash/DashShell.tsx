import type { ReactNode } from 'react';
import { getLocale } from 'next-intl/server';
import { requireRole } from '@/lib/guard';
import { getMe } from '@/lib/api.server';
import { strength } from '@/lib/dash';
import { getProfile, getQueue, getResumes } from '@/lib/dash.server';
import { DashHead } from './DashHead';
import { DashNav } from './DashNav';
import '../../app/dash.css';

const ZONE = 'Asia/Dubai';
/** The seeker space: green side menu (tab bar on phones) and the page title. Used by My Dashboard and by Upload CV, so both look the same. */
export async function DashShell({ children, back }: { children: ReactNode; back: string }) {
  await requireRole(['seeker'], back);
  const [locale, me, p, cvs, queue] = await Promise.all([getLocale(), getMe(), getProfile().catch(() => null), getResumes().catch(() => []), getQueue()]);
  const s = p ? strength(p, cvs.length > 0) : { pct: 0, todo: [] };
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: ZONE }).format(now));
  const today = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONE }).format(now);
  const name = (p?.fullName ?? '').split(' ')[0];
  return <div className="dx">
    <DashNav name={p?.fullName ?? ''} email={me?.email ?? ''} queue={queue} todo={s.todo} pct={s.pct} />
    <div className="dx-main">
      <DashHead name={name} today={today} greeting={hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'} />
      {children}
    </div>
  </div>;
}
