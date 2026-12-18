'use client';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { money } from '@/lib/format';
import type { Plan } from '@/lib/services';
import { makeT } from '@/lib/t';
import { BuyButton } from '../shop/Shop';

export type Offers = { pack: Plan | null; navigator: Plan | null };
const grant = (p: Plan, kind: string) => p.grants?.find((g) => g.kind === kind);

/** Shown in place of a dead end when someone has no tailoring credits: what to buy, what it costs, and where the credits appear. */
export function CreditOffer({ offers, freeDrafts }: { offers: Offers; freeDrafts: boolean }) {
  const locale = useLocale(); const t = makeT(locale);
  const card = (p: Plan, title: string, lines: string[], main: boolean) => <div className={main ? 'dx-buy main' : 'dx-buy'}>
    <div><b>{title}</b><span className="num">{money(p.priceMinor, p.currency, locale)}</span></div>
    <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
    <BuyButton plan={p.code} label="Buy now" className={`btn btn-sm ${main ? 'btn-g' : 'btn-o'}`} signedIn isSeeker />
  </div>;
  const uses = (p: Plan) => { const g = grant(p, 'ai_cv_tailoring'); return g ? [t(`${g.quota} tailored CVs`), ...(g.days ? [t(`Valid for ${g.days} days`)] : [])] : []; };
  const { pack, navigator } = offers;
  return <div className="dx-offer" role="status">
    <b>{t('You have no CV tailoring credits')}</b>
    <p>{t('Each tailored CV uses 1 credit. Choose how to get more. They appear here as soon as your payment is confirmed.')}</p>
    {(pack || navigator) ? <div className="dx-buys">
      {pack && card(pack, t('CV tailoring credits'), uses(pack), true)}
      {navigator && card(navigator, t('Career Navigator'), [t('Job agents that apply to matching roles for you'), ...uses(navigator)], !pack)}
    </div> : <Link href="/contact" className="btn btn-g btn-sm">{t('Contact us')}</Link>}
    {freeDrafts && <p className="small">{t('Profile summary and Cover email do not use credits. You can make those now.')}</p>}
  </div>;
}
