import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe } from '@/lib/api.server';
import { dateFmt } from '@/lib/format';
import { LEAD_STATUS, type StaffApp } from '@/lib/staff';
import { StaffHead } from '@/components/staff/Head';

export const metadata = { title: 'Overview' };
interface Dash { byStatus: Record<string, number>; recent: { id: number; leadId: string; kind: string; createdAt: string; name: string | null }[]; unassigned: number }
export default async function Page({ params }: PageProps<'/[locale]/staff'>) {
  const { locale } = await params; setRequestLocale(locale);
  const me = await getMe();
  const [d, apps, held, ing] = await Promise.all([api<Dash>('/crm/dashboard'), api<StaffApp[]>('/staff/applications?status=applied'), api<unknown[]>('/staff/jobs-held'), api<Record<string, number>>('/admin/sources/stats')]);
  const total = Object.values(d.byStatus).reduce((a, b) => a + b, 0);
  return <>
    <StaffHead title={`Hello${me?.fullName ? ', ' + me.fullName : ''}`} />
    <div className="d-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, marginBottom: 22 }}>
      {[[total, me?.role === 'admin' ? 'Leads in total' : 'Your leads', '/staff/leads'], [d.byStatus.new ?? 0, 'New leads', '/staff/leads?status=new'], [d.unassigned, 'Unassigned', '/staff/leads?unassigned=true'], [apps.length, 'Applications to review', '/staff/applications?status=applied'], [held.length, 'Jobs held for review', '/staff/jobs#held'], [ing.live ?? 0, 'Live scraped jobs', me?.role === 'admin' ? '/staff/admin/sources' : '/staff/jobs']].map(([n, l, h]) =>
        <Link key={l as string} href={h as string} className="d-card" style={{ padding: 16, display: 'block' }}><b style={{ fontSize: 28, display: 'block' }}>{n}</b><small className="muted">{l}</small></Link>)}
    </div>
    <div className="d-card"><div className="d-h"><h2>Pipeline</h2></div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{Object.entries(LEAD_STATUS).map(([k, [l, c]]) => <Link key={k} href={`/staff/leads?status=${k}`} className={`pill ${c}`}>{l}: {d.byStatus[k] ?? 0}</Link>)}</div>
    </div>
    <div className="d-card" style={{ marginTop: 16 }}><div className="d-h"><h2>Recent activity</h2></div>
      {d.recent.length ? <div className="tbl-wrap"><table className="tbl"><tbody>{d.recent.map((r) => <tr key={r.id}><td><Link href={`/staff/leads/${r.leadId}`}>{r.name || 'Lead'}</Link></td><td>{r.kind.replace(/_/g, ' ')}</td><td>{dateFmt(r.createdAt, locale)}</td></tr>)}</tbody></table></div> : <p className="small muted">Nothing yet.</p>}
    </div>
  </>;
}
