import { setRequestLocale } from 'next-intl/server';
import { api, getMe } from '@/lib/api.server';
import type { Employer, StaffUser } from '@/lib/staff';
import { StaffHead } from '@/components/staff/Head';
import { EmployerForm, MemberForm } from '@/components/staff/StaffClient';

export const metadata = { title: 'Employers' };
export default async function Page({ params }: PageProps<'/[locale]/staff/employers'>) {
  const { locale } = await params; setRequestLocale(locale);
  const me = await getMe(); const admin = me?.role === 'admin';
  const [rows, staff] = await Promise.all([api<Employer[]>(admin ? '/admin/employers' : '/staff/employers'), admin ? api<StaffUser[]>('/admin/staff') : Promise.resolve([] as StaffUser[])]);
  return <>
    <StaffHead title="Employers" />
    <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Employer</th><th>Industry</th><th>Live jobs</th><th>Team</th>{admin && <th>Assign staff</th>}</tr></thead><tbody>
      {rows.map((e) => <tr key={e.id}><td><b>{e.name}</b>{e.confidential && <> <span className="pill">Confidential</span></>}</td><td>{e.industry ?? '–'}</td><td>{e.liveJobs}</td><td>{e.members}</td>{admin && <td><MemberForm employerId={e.id} staff={staff.filter((s) => s.role === 'staff')} /></td>}</tr>)}
      {!rows.length && <tr><td colSpan={5} className="muted">{admin ? 'No employers yet.' : 'You are not assigned to an employer yet.'}</td></tr>}
    </tbody></table></div>
    {admin && <div className="d-card" style={{ marginTop: 18 }}><div className="d-h"><h2>Add an employer</h2></div><EmployerForm /></div>}
  </>;
}
