import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getMe, publicApi } from '@/lib/api.server';
import { money } from '@/lib/format';
import { PLAN_OF, priceOf, SERVICES, type Plan } from '@/lib/services';
import { makeT } from '@/lib/t';
import { BuyButton } from '@/components/shop/Shop';
import { BodyClass } from '@/components/Shell';
import { Ck, Lock } from '@/components/icons';

type P = PageProps<'/[locale]/solutions/[slug]'>;
export function generateStaticParams() { return SERVICES.map((s) => ({ slug: s.id })); }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params; const s = SERVICES.find((x) => x.id === slug);
  return s ? { title: s.n, description: s.sub } : {};
}
export default async function Page({ params }: P) {
  const { locale, slug } = await params; setRequestLocale(locale); const t = makeT(locale);
  const i = SERVICES.findIndex((x) => x.id === slug); if (i < 0) notFound();
  const s = SERVICES[i]; const prev = SERVICES[(i + 4) % 5], next = SERVICES[(i + 1) % 5];
  const [plans, me] = await Promise.all([publicApi<Plan[]>('/plans', 300), getMe()]);
  const pr = priceOf(s, plans); const price = money(pr.minor, pr.currency, locale);
  const faq: [string, string][] = [['How long does it take?', `Most clients receive their first deliverable within 5 working days of the intake.${s.lead ? ' Leadership Aid runs over 8–12 weeks with your advisor.' : ''}`], ['Who works on my profile?', 'A consultant with talent-acquisition experience in the GCC, with review from senior recruiters who hire in the region.'], ['Is my search kept confidential?', 'Yes. We never share your details with an employer or recruiter without your approval.'], ['What if I am not satisfied?', 'Refinement rounds are included. If something still is not right, talk to us and we will make it right.']];
  const buy = (cls: string, label = 'Buy now') => <BuyButton plan={PLAN_OF[s.id]} label={label} className={cls} signedIn={!!me} isSeeker={me?.role === 'seeker'} />;
  return <section className="wrap" style={{ paddingTop: 64 }}>
    <BodyClass name="has-bar" />
    <div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><Link href="/solutions">{t('Career Solutions')}</Link><span>/</span><span>{t(s.n)}</span></div>
    <div className="sv-g">
      <div>
        <div className="sv-hero">{s.lead ? <span className="tag au">{t('For leaders · Senior & C-suite')}</span> : <span className="tag gr">{t(`Career solution ${i + 1} of 5`)}</span>}<h1>{t(s.n)}</h1><p className="lede">{t(s.sub)}</p></div>
        <div className="prose" style={{ marginTop: 40 }}>
          <div>{s.body.map((p) => <p key={p}>{t(p)}</p>)}</div>
          <div><h2>{t('What’s included')}</h2><div className="incl">{s.inc.map((x) => <div key={x} className="rv"><Ck /><b>{t(x)}</b></div>)}</div></div>
          <div><h2>{t('How it works')}</h2><div className="proc">{s.proc.map(([a, b]) => <div key={a} className="rv"><b>{t(a)}</b><span>{t(b)}</span></div>)}</div></div>
          <div><h2>{t('Questions')}</h2><div className="faq">{faq.map(([q, a], k) => <details key={q} open={k === 0}><summary>{t(q)}<i>+</i></summary><p>{t(a)}</p></details>)}</div></div>
        </div>
      </div>
      <aside className={`buy${s.lead ? ' ld' : ''}`}>
        <h4>{t(s.lead ? 'For leaders' : 'One-time service')}</h4>
        <div><div className="price-big num"><b>{price}</b><small>{t(s.lead ? 'One-time investment' : 'one-time')}</small></div><span className="small" style={s.lead ? { color: '#B4BAD0' } : undefined}>{t('Inclusive of all taxes')}</span></div>
        <ul>{s.inc.map((x) => <li key={x}><Ck /><span>{t(x)}</span></li>)}</ul>
        {s.lead ? <><Link href="/contact?topic=Leadership%20Aid" className="btn btn-w">{t('Book a confidential call')} <span className="ar">{t('→')}</span></Link>{buy('btn btn-o', 'Buy now')}</> : buy('btn btn-g')}
        <div className="secure"><Lock />{t('100% safe and secure payments with Khaleej Careers')}</div>
      </aside>
    </div>
    <div className="mbar"><div className="num"><b>{price}</b><small>{t('Inclusive of all taxes')}</small></div>{buy('btn btn-g')}</div>
    <div className="pn"><Link href={`/solutions/${prev.id}`}><span>{t('← Previous')}</span><b>{t(prev.n)}</b></Link><Link href={`/solutions/${next.id}`}><span>{t('Next →')}</span><b>{t(next.n)}</b></Link></div>
  </section>;
}
