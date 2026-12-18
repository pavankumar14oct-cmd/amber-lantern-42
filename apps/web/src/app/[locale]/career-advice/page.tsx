import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { PageHead } from '@/components/jobs';

export const metadata = { title: 'Career advice' };
const ARTS: [string, string, number][] = [['Working in the GCC', 'How notice periods work across the six GCC countries', 6], ['CV & cover letters', 'What GCC recruiters look for in a senior CV', 5], ['Interviews', 'Preparing for a panel interview at director level', 7], ['Salary & negotiation', 'Understanding GCC packages: basic, housing and allowances', 8], ['Job search', 'Why most leadership roles are never advertised', 4], ['Career growth', 'Moving from country manager to regional role', 6]];
export default async function Page({ params }: PageProps<'/[locale]/career-advice'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  return <>
    <PageHead t={t} crumb="Career Advice" title="Career advice" lede="Practical guides for professionals building a career in the Gulf." />
    <section className="wrap">
      <div className="adv-g">{ARTS.map(([c, title, m]) => <div key={title} className="adv"><span className="tag">{t(c)}</span><h3>{t(title)}</h3><small>{t(`${m} min read`)} · {t('Coming soon')}</small></div>)}</div>
    </section>
  </>;
}
