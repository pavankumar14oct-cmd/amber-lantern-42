'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { call, get, post, put } from '@/lib/api.client';
import { money } from '@/lib/format';
import { errorText } from '@/lib/errors';
import { makeT } from '@/lib/t';
import { useToast } from '../Shell';
import { Lock } from '../icons';

export interface Cart { id: string; items: { planCode: string; quantity: number; nameEn: string; nameAr: string; priceMinor: number; currency: string; active: boolean }[]; currency: string; subtotalMinor: number; discountMinor: number; totalMinor: number; discountCode: string | null }

/** "Buy now": adds the plan to the cart (sign-in first if needed) and goes to the cart. */
export function BuyButton({ plan, label, className, signedIn, isSeeker }: { plan: string; label: string; className: string; signedIn: boolean; isSeeker: boolean }) {
  const t = makeT(useLocale()); const router = useRouter(); const toast = useToast(); const [busy, setBusy] = useState(false);
  return <button type="button" className={className} disabled={busy} onClick={async () => {
    if (!signedIn) { router.push(`/sign-up?next=${encodeURIComponent(`/cart?add=${plan}`)}`); return; }
    if (!isSeeker) { toast('Staff accounts cannot buy services.'); return; }
    setBusy(true); const r = await put(`/cart/items/${plan}`, { quantity: 1 }); setBusy(false);
    if (!r.ok) { toast(errorText(r.error)); return; }
    router.push('/cart');
  }}>{t(label)} <span className="ar">{t('→')}</span></button>;
}

export function CartView({ initial }: { initial: Cart }) {
  const locale = useLocale(); const t = makeT(locale); const toast = useToast();
  const [cart, setCart] = useState(initial); const [code, setCode] = useState(initial.discountCode ?? ''); const [busy, setBusy] = useState(false); const [codeErr, setCodeErr] = useState('');
  const reload = async (c = code) => { const r = await get<Cart>(`/cart${c ? `?discount=${encodeURIComponent(c)}` : ''}`); if (r.ok) { setCart(r.data); setCodeErr(''); } else { setCodeErr(t(errorText(r.error))); if (c) { const x = await get<Cart>('/cart'); if (x.ok) setCart(x.data); } } };
  const m = (n: number) => money(n, cart.currency, locale);
  if (!cart.items.length) return <div className="empty"><b>{t('Your cart is empty.')}</b><Link href="/solutions" className="btn btn-g" style={{ marginTop: 14 }}>{t('See career services')}</Link></div>;
  return <div className="d-g" style={{ padding: 0 }}>
    <div className="d-main"><div className="d-card">
      {cart.items.map((i) => <div key={i.planCode} className="d-rec" style={{ cursor: 'default' }}><div style={{ flex: 1 }}><b>{locale === 'ar' ? i.nameAr : i.nameEn}</b>{!i.active && <small className="form-err">{t('No longer available')}</small>}</div>
        <span className="num">{money(i.priceMinor, i.currency, locale)}</span>
        <button type="button" className="linkish small" onClick={async () => { await call('DELETE', `/cart/items/${i.planCode}`); reload(); }}>{t('Remove')}</button></div>)}
    </div></div>
    <aside className="d-side"><div className="d-card buy stack" style={{ position: 'static' }}>
      <div className="row" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{t('Subtotal')}</span><b className="num">{m(cart.subtotalMinor)}</b></div>
      {cart.discountMinor > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{t('Discount')} ({cart.discountCode})</span><b className="num">−{m(cart.discountMinor)}</b></div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20 }}><span>{t('Total')}</span><b className="num">{m(cart.totalMinor)}</b></div>
      <form onSubmit={(e) => { e.preventDefault(); reload(code.trim()); }} style={{ display: 'flex', gap: 8 }}><input aria-label={t('Discount code')} placeholder={t('Discount code')} value={code} onChange={(e) => setCode(e.target.value)} style={{ flex: 1 }} /><button className="btn btn-o btn-sm">{t('Apply')}</button></form>
      {codeErr && <p className="form-err">{codeErr}</p>}
      <button type="button" className="btn btn-g" disabled={busy} onClick={async () => {
        setBusy(true); const r = await post<{ orderId: string; paymentUrl: string }>('/checkout', cart.discountCode ? { discountCode: cart.discountCode } : {}); setBusy(false);
        if (!r.ok) { toast(errorText(r.error)); return; }
        location.href = r.data.paymentUrl;
      }}>{t('Continue to payment')}</button>
      <div className="secure"><Lock />{t('100% safe and secure payments with Khaleej Careers')}</div>
      <p className="small">{t('Prices include all taxes. Your service starts as soon as the payment is confirmed, and your invoice is emailed to you.')}</p>
    </div></aside>
  </div>;
}

export function RetryPayment({ id }: { id: string }) {
  const t = makeT(useLocale()); const toast = useToast(); const [busy, setBusy] = useState(false);
  return <button type="button" className="btn btn-g btn-sm" disabled={busy} onClick={async () => { setBusy(true); const r = await post<{ paymentUrl: string }>(`/me/orders/${id}/retry`); setBusy(false); if (r.ok) location.href = r.data.paymentUrl; else toast(errorText(r.error)); }}>{t('Try payment again')}</button>;
}
