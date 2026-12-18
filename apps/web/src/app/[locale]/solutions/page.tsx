import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api.server';
import { money } from '@/lib/format';
import { priceOf, SERVICES, type Plan } from '@/lib/services';
import { makeT } from '@/lib/t';
import { Finder } from '@/components/shop/Finder';
import { ServiceIcon } from '@/components/ServiceIcon';
import { Ck } from '@/components/icons';

export const metadata = { title: 'Career solutions', description: 'Resume Writing, LinkedIn Optimization, Interview Preparation, Career Navigator and Leadership Aid.' };
export default async function Page({ params }: PageProps<'/[locale]/solutions'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const plans = await publicApi<Plan[]>('/plans', 300);
  const prices = SERVICES.map((s) => { const p = priceOf(s, plans); return money(p.minor, p.currency, locale); });
  const lead = SERVICES[4];
  const rows: string[][] = [['Best for', ...SERVICES.map((s) => s.best)], ['Resume rewrite', 'y', 'n', 'n', 'n', 'Multiple versions'], ['LinkedIn optimisation', 'n', 'y', 'n', 'n', 'Executive level'], ['Interview coaching', 'n', 'n', 'y', 'n', 'n'], ['Recruiter & headhunter access', 'n', 'n', 'n', 'y', 'Dedicated'], ['Hidden job market', 'n', 'n', 'n', 'y', 'y'], ['Personal brand & narrative', 'n', 'n', 'n', 'n', 'y'], ['Price', ...prices]];
  return <>
    <section className="ph"><div className="wrap"><div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><span>{t('Career Solutions')}</span></div><h1>{t('Five services. One strategic objective.')}</h1><p className="lede">{t('Each engagement is built around positioning, visibility and access, not volume. Delivered by talent-acquisition experts who hire across the GCC.')}</p></div></section>
    <section className="wrap">
      <div className="svgrid">
        {SERVICES.filter((s) => !s.lead).map((s, i) => <Link key={s.id} className="svc rv" href={`/solutions/${s.id}`}><span className="ic"><ServiceIcon name={s.icon} /></span><div><h3>{t(s.n)}</h3><p style={{ marginTop: 6 }}>{t(s.card)}</p></div><div className="ft"><b className="num">{prices[i]}</b><span>{t('Details →')}</span></div></Link>)}
        <Link className="svc lead rv" href="/solutions/leadership-aid"><span className="spot" />
          <div style={{ position: 'relative', zIndex: 1 }}><span className="tag">{t('For leaders · Senior & C-suite')}</span><h3>{t('Leadership Aid')}</h3><p>{t(lead.sub)} {t('It is not a transactional service.')}</p>
            <div className="bot"><div className="price"><b className="num">{prices[4]}</b><small>{t('One-time investment, inclusive of all taxes')}</small></div><span className="btn btn-w">{t('Explore the programme')} <span className="ar">{t('→')}</span></span></div></div>
          <ul>{lead.inc.map((x) => <li key={x}><Ck /><span>{t(x)}</span></li>)}</ul></Link>
      </div>
      <Finder prices={prices} />
      <h2 className="h2 rv" style={{ marginTop: 72, fontSize: 'clamp(26px,3vw,36px)' }}>{t('Compare side by side')}</h2>
      <div className="cmp-wrap rv"><table className="cmp"><thead><tr><th />{SERVICES.map((s) => <th key={s.id} className={s.lead ? 'hl' : ''}>{t(s.n)}</th>)}</tr></thead><tbody>
        {rows.map((r) => <tr key={r[0]}><th>{t(r[0])}</th>{r.slice(1).map((c, i) => <td key={i} className={`${c === 'y' ? 'y' : c === 'n' ? 'n' : ''} ${i === 4 ? 'hl' : ''} num`}>{c === 'y' ? <Ck width={18} height={18} /> : c === 'n' ? '—' : t(c)}</td>)}</tr>)}
      </tbody></table></div>
    </section>
  </>;
}
