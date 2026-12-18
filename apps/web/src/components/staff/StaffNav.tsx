'use client';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { makeT } from '@/lib/t';

const STAFF: [string, string][] = [['/staff', 'Overview'], ['/staff/leads', 'Leads'], ['/staff/applications', 'Applications'], ['/staff/jobs', 'Jobs'], ['/staff/employers', 'Employers']];
const ADMIN: [string, string][] = [['/staff/admin/team', 'Team'], ['/staff/admin/sources', 'Job sources'], ['/staff/admin/agency', 'Agency list'], ['/staff/admin/orders', 'Orders & invoices'], ['/staff/admin/ai', 'AI usage'], ['/staff/admin/audit', 'Audit log']];
export function StaffNav({ admin }: { admin: boolean }) {
  const t = makeT(useLocale()); const path = usePathname();
  const cur = (h: string) => (h === '/staff' ? path === h : path === h || path.startsWith(h + '/')) ? 'page' as const : undefined;
  return <nav className="staff-side" aria-label={t('Staff console')}>
    {STAFF.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h)}>{t(l)}</Link>)}
    {admin && <><small className="muted" style={{ padding: '14px 12px 4px', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('Admin')}</small>
      {ADMIN.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h)}>{t(l)}</Link>)}</>}
  </nav>;
}
