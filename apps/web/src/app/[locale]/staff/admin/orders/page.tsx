import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import { dateFmt, money } from '@/lib/format';
import { StaffHead } from '@/components/staff/Head';
import { InvoiceRetry } from '@/components/staff/StaffClient';

export const metadata = { title: 'Orders & invoices' };
interface Row { o: { id: string; status: string; totalMinor: number; currency: string; createdAt: string; paidAt: string | null; provider?: string }; email: string }
interface Inv { id: string; orderId: string; provider: string; status: string; attempts: number; lastError: string | null; createdAt: string }
const ST: Record<string, string> = { paid: 'ok', pending: 'warn', failed: 'bad', cancelled: 'bad' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/staff/admin/orders'>) {
  const { locale } = await params; setRequestLocale(locale);
  const sp = await searchParams; const status = typeof sp.status === 'string' ? sp.status : '';
  const [rows, failed] = await Promise.all([api<Row[]>(`/admin/orders${status ? `?status=${status}` : ''}`), api<Inv[]>('/admin/invoices/failed')]);
  const paid = rows.filter((r) => r.o.status === 'paid');
  return <>
    <StaffHead title="Orders & invoices" />
    {failed.length > 0 && <div className="d-card" style={{ marginBottom: 18 }}><div className="d-h"><h2>Invoices that failed ({failed.length})</h2></div>
      <div className="tbl-wrap"><table className="tbl"><tbody>{failed.map((i) => <tr key={i.id}><td>{i.orderId.slice(0, 8).toUpperCase()}</td><td>{i.provider}</td><td><small>{i.lastError ?? ''}</small></td><td>{i.attempts} tries</td><td><InvoiceRetry orderId={i.orderId} /></td></tr>)}</tbody></table></div></div>}
    <nav className="dash-nav" style={{ marginTop: 0 }}>{[['', 'All'], ['paid', 'Paid'], ['pending', 'Awaiting payment'], ['failed', 'Failed'], ['refunded', 'Refunded']].map(([k, l]) => <Link key={k} href={`/staff/admin/orders${k ? `?status=${k}` : ''}`} aria-current={status === k ? 'page' : undefined}>{l}</Link>)}</nav>
    {paid.length > 0 && <p className="small muted" style={{ marginTop: 12 }}>{paid.length} paid on this page.</p>}
    <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Created</th></tr></thead><tbody>
      {rows.map(({ o, email }) => <tr key={o.id}><td>{o.id.slice(0, 8).toUpperCase()}</td><td dir="ltr" style={{ textAlign: 'start' }}>{email}</td><td>{money(o.totalMinor, o.currency, locale)}</td><td><span className={`pill ${ST[o.status] ?? ''}`}>{o.status}</span></td><td>{dateFmt(o.createdAt, locale)}</td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="muted">No orders.</td></tr>}
    </tbody></table></div>
  </>;
}
