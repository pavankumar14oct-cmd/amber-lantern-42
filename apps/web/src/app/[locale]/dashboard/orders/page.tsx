import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import { ENT_LABEL, type Ent } from '@/lib/dash';
import { dateFmt, money } from '@/lib/format';
import { makeT } from '@/lib/t';

export const metadata = { title: 'Orders & services' };
const ORDER_STATUS: Record<string, [string, string]> = { pending: ['Awaiting payment', 'warn'], paid: ['Paid', 'ok'], failed: ['Payment failed', 'bad'], cancelled: ['Cancelled', 'bad'], refunded: ['Refunded', ''] };
interface Order { id: string; status: string; totalMinor: number; currency: string; createdAt: string; paidAt: string | null }
export default async function Page({ params, searchParams }: PageProps<'/[locale]/dashboard/orders'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const { payment } = await searchParams;
  const [orders, ents] = await Promise.all([api<Order[]>('/me/orders'), api<Ent[]>('/me/entitlements')]);
  return <>
    <section className="wrap d-g">
      <div className="d-main">
        {payment === 'succeeded' && <div className="oneclick"><span className="oc-ic">✓</span><div><b>{t('Payment received. Thank you.')}</b><span>{t('Your services are active below. We emailed you the next step and your invoice.')}</span></div></div>}
        {payment === 'failed' && <div className="oneclick"><span className="oc-ic">!</span><div><b>{t('Your payment did not go through')}</b><span>{t('Nothing was charged. You can try again from the order.')}</span></div></div>}
        <div className="d-card"><div className="d-h"><h2>{t('Orders')}</h2></div>
          {orders.length ? <div className="tbl-wrap"><table className="tbl"><thead><tr><th>{t('Order')}</th><th>{t('Date')}</th><th>{t('Total')}</th><th>{t('Status')}</th></tr></thead><tbody>
            {orders.map((o) => <tr key={o.id}><td><Link href={`/dashboard/orders/${o.id}`}>{o.id.slice(0, 8).toUpperCase()}</Link></td><td>{dateFmt(o.createdAt, locale)}</td><td className="num">{money(o.totalMinor, o.currency, locale)}</td><td><span className={`pill ${ORDER_STATUS[o.status]?.[1] ?? ''}`}>{t(ORDER_STATUS[o.status]?.[0] ?? o.status)}</span></td></tr>)}
          </tbody></table></div> : <p className="small">{t('No orders yet.')} <Link href="/solutions">{t('See career services')}</Link></p>}
        </div>
      </div>
      <aside className="d-side"><div className="d-card"><div className="d-h"><h2>{t('Your services')}</h2></div>
        {ents.length ? ents.map((e) => <div key={e.id} className="d-mini" style={{ display: 'block' }}><b>{t(ENT_LABEL[e.kind] ?? e.kind)}</b><small>{t(e.status === 'active' ? 'Active' : e.status)}{e.quotaTotal != null ? ` · ${t(`${e.quotaTotal - e.quotaUsed} of ${e.quotaTotal}`)}` : ''}{e.expiresAt ? ` · ${t('Until')} ${dateFmt(e.expiresAt, locale)}` : ''}</small></div>) : <p className="small">{t('No services yet.')}</p>}
      </div></aside>
    </section>
  </>;
}
