import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api.server';
import { isConfidential, type PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { Mark, PageHead } from '@/components/jobs';

export const metadata = { title: 'Companies hiring across the GCC' };
export default async function Page({ params }: PageProps<'/[locale]/companies'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const all: PublicJob[] = [];
  for (let page = 1; page <= 4; page++) { const r = await publicApi<{ items: PublicJob[]; total: number }>(`/jobs?sort=newest&pageSize=50&page=${page}`, 300); if (!r) break; all.push(...r.items); if (all.length >= r.total) break; }
  const by = new Map<string, PublicJob[]>();
  for (const j of all) if (!isConfidential(j)) by.set(j.employer, [...(by.get(j.employer) ?? []), j]);
  const cos = [...by.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  return <>
    <PageHead t={t} crumb="Companies" title="Companies hiring across the GCC" lede="Employers with open roles on Khaleej Careers." />
    <section className="wrap">
      <div className="co-g">{cos.map(([c, js]) => <Link key={c} className="co-c" href={`/jobs?q=${encodeURIComponent(c)}`}><Mark j={js[0]} t={t} /><div><b>{c}</b><small>{[js[0].industry, js[0].city].filter(Boolean).map((x) => t(x!)).join(' · ')}</small></div><span className="tag gr">{t(`${js.length} open role${js.length > 1 ? 's' : ''}`)}</span></Link>)}</div>
      {!cos.length && <p className="small">{t('No companies to show yet.')}</p>}
      <p className="small" style={{ marginTop: 20 }}>{t('Some employers recruit confidentially and are not listed here.')}</p>
    </section>
  </>;
}
