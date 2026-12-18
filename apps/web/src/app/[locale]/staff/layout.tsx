import { requireRole } from '@/lib/guard';
import { StaffNav } from '@/components/staff/StaffNav';
import { SignOut } from '@/components/dash/DashNav';

export const metadata = { title: { template: '%s · Staff · Khaleej Careers', default: 'Staff console' }, robots: { index: false } };
export default async function StaffLayout({ children }: LayoutProps<'/[locale]/staff'>) {
  const me = await requireRole(['staff', 'admin'], '/staff');
  return <section className="wrap staff-g" style={{ paddingBottom: 60 }}>
    <div><StaffNav admin={me.role === 'admin'} /><div style={{ padding: '18px 12px 0' }}><small className="muted" style={{ display: 'block', marginBottom: 8, wordBreak: 'break-all' }}>{me.email}</small><SignOut /></div></div>
    <div style={{ minWidth: 0 }}>{children}</div>
  </section>;
}
