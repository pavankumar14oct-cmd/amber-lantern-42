import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { requireRole } from '@/lib/guard';
import { makeT } from '@/lib/t';
import { PageHead } from '@/components/jobs';
import { CartView, type Cart } from '@/components/shop/Shop';

export const metadata = { title: 'Your cart' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/cart'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  await requireRole(['seeker'], '/cart');
  const { add } = await searchParams;
  // Arriving from "Buy now" before signing in: add the plan now.
  if (typeof add === 'string' && /^[a-z_]{2,40}$/.test(add)) await api(`/cart/items/${add}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quantity: 1 }) }).catch(() => null);
  const cart = await api<Cart>('/cart');
  return <>
    <PageHead t={t} crumb="Cart" title="Your cart" parents={[['/solutions', 'Career Solutions']]} />
    <section className="wrap" style={{ paddingTop: 28 }}><CartView initial={cart} /></section>
  </>;
}
