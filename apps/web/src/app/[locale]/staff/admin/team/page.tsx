import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe } from '@/lib/api.server';
import { dateFmt } from '@/lib/format';
import type { StaffUser } from '@/lib/staff';
import { StaffHead } from '@/components/staff/Head';
import { StaffCreate, UserStatus } from '@/components/staff/StaffClient';

export const metadata = { title: 'Team' };
export default async function Page({ params }: PageProps<'/[locale]/staff/admin/team'>) {
  const { locale } = await params; setRequestLocale(locale);
  const [rows, me] = await Promise.all([api<StaffUser[]>('/admin/staff'), getMe()]);
  return <>
    <StaffHead title="Team" />
    <StaffCreate />
    <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Email</th><th>Role</th><th>Leads</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((u) => <tr key={u.id}><td dir="ltr" style={{ textAlign: 'start' }}>{u.email}</td><td>{u.role === 'admin' ? 'Admin' : 'Staff'}</td><td><Link href={`/staff/leads?owner=${u.id}`}>{u.leads}</Link></td><td>{u.lastLoginAt ? dateFmt(u.lastLoginAt, locale) : 'Never'}</td>
        <td><span className={`pill ${u.status === 'active' ? 'ok' : 'bad'}`}>{u.status}</span></td><td>{u.id !== me?.id && <UserStatus id={u.id} status={u.status} />}</td></tr>)}
    </tbody></table></div>
    <p className="small muted" style={{ marginTop: 12 }}>New team members sign in with a one-time email code, or set a password through “Forgot password”. Locking an account signs it out everywhere.</p>
  </>;
}
