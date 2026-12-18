import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { StaffHead } from '@/components/staff/Head';
import { AgencyApprove, AgencyImport } from '@/components/staff/StaffClient';

export const metadata = { title: 'Agency list' };
interface Contact { id: string; agency: string; location: string; email: string; approved: boolean; suppressed: boolean }
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/admin/agency'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const location = typeof sp.location === 'string' ? sp.location : '';
  const rows = await api<Contact[]>(`/admin/agency-contacts${location ? `?location=${encodeURIComponent(location)}` : ''}`);
  const locs = [...new Set(rows.map((r) => r.location))];
  return <>
    <StaffHead title="Agency list" />
    <div className="d-card" style={{ marginBottom: 18 }}><div className="d-h"><h2>Import contacts</h2></div><AgencyImport /><p className="small muted">Rows with an email already in the list are updated. Contacts who unsubscribed or bounced stay suppressed and are never emailed.</p></div>
    {locs.length > 1 && !location && <p className="small">Locations: {locs.join(', ')}</p>}
    <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Agency</th><th>Location</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((c) => <tr key={c.id}><td>{c.agency}</td><td>{c.location}</td><td dir="ltr" style={{ textAlign: 'start' }}>{c.email}</td>
        <td>{c.suppressed ? <span className="pill bad">Unsubscribed or bounced</span> : c.approved ? <span className="pill ok">Included</span> : <span className="pill">Excluded</span>}</td><td><AgencyApprove id={c.id} approved={c.approved} /></td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="muted">No contacts yet. Import the agency list above.</td></tr>}
    </tbody></table></div>
  </>;
}
