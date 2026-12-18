import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { api, ApiError } from '@/lib/api.server';
import { ENT_LABEL } from '@/lib/dash';
import { dateFmt, money } from '@/lib/format';
import { makeT } from '@/lib/t';
import { RetryPayment } from '@/components/shop/Shop';

const STATUS: Record<string, string> = { pending: 'Awaiting payment', paid: 'Paid', failed: 'Payment failed', cancelled: 'Cancelled', refunded: 'Refunded' };
interface Order { id: string; status: string; subtotalMinor: number; discountMinor: number; totalMinor: number; currency: string; discountCode: string | null; createdAt: string; paidAt: string | null; items: { id: string; nameEn: string; priceMinor: number; quantity: number }[]; invoice: { number: string | null; status: string; url: string | null } | null; entitlements: { id: string; kind: string }[] }
export default async function Page({ params }: PageProps<'/[locale]/dashboard/orders/[id]'>) {
  const { locale, id } = await params; setRequestLocale(locale); const t = makeT(locale);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const o = await api<Order>(`/me/orders/${id}`).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  const m = (n: number) => money(n, o.currency, locale);
  return <>
    <section className="wrap d-g"><div className="d-main"><div className="d-card stack">
      <dl className="kv"><dt>{t('Status')}</dt><dd>{t(STATUS[o.status] ?? o.status)}</dd><dt>{t('Placed')}</dt><dd>{dateFmt(o.createdAt, locale)}</dd>{o.paidAt && <><dt>{t('Paid')}</dt><dd>{dateFmt(o.paidAt, locale)}</dd></>}</dl>
      <div className="tbl-wrap"><table className="tbl"><tbody>
        {o.items.map((i) => <tr key={i.id}><td>{i.nameEn}</td><td className="num" style={{ textAlign: 'end' }}>{m(i.priceMinor * i.quantity)}</td></tr>)}
        {o.discountMinor > 0 && <tr><td>{t('Discount')} {o.discountCode}</td><td className="num" style={{ textAlign: 'end' }}>−{m(o.discountMinor)}</td></tr>}
        <tr><th>{t('Total')}</th><th className="num" style={{ textAlign: 'end' }}>{m(o.totalMinor)}</th></tr>
      </tbody></table></div>
      {(o.status === 'pending' || o.status === 'failed') && <div><RetryPayment id={o.id} /></div>}
      {o.invoice && <p className="small">{t('Invoice')}: {o.invoice.number ?? t('being issued')}{o.invoice.url && <> · <a href={o.invoice.url}>{t('View invoice')}</a></>}</p>}
      {o.entitlements.length > 0 && <p className="small">{t('Activated')}: {o.entitlements.map((e) => t(ENT_LABEL[e.kind] ?? e.kind)).join(', ')}</p>}
    </div></div></section>
  </>;
}
