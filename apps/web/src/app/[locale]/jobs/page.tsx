import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe, publicApi } from '@/lib/api.server';
import { COUNTRY_LABEL, LEVEL_LABEL, TYPE_LABEL, type PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { ListRow, titleOf } from '@/components/jobs';
import { ApplyButton, Filters, FiltersButton, MatchFilter, SearchBar, SortSelect, type FacetGroup } from '@/components/jobs-ui/JobsClient';
import { Bolt, Ck } from '@/components/icons';

export const metadata: Metadata = { title: 'Find jobs across the GCC', description: 'Roles at every level across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait.' };
type Facet = { value: string; n: number };
type Result = { items: PublicJob[]; total: number; page: number; pageSize: number; facets: Record<'country' | 'level' | 'func' | 'industry', Facet[]> };
const PER = 10;
const LIST_KEYS = ['country', 'level', 'func', 'industry', 'type'] as const;

export default async function Jobs({ params, searchParams }: PageProps<'/[locale]/jobs'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const sp = await searchParams; const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? '';
  const q = one('q'); const sort = one('sort') || (q ? 'relevance' : 'newest'); const page = Math.max(1, Number(one('page')) || 1);
  const selected: Record<string, string[]> = {};
  const qs = new URLSearchParams({ sort, page: String(page), pageSize: String(PER) });
  if (q) qs.set('q', q);
  for (const k of LIST_KEYS) { const v = one(k).split(',').filter(Boolean); if (v.length) { selected[k] = v; qs.set(k, v.join(',')); } }
  if (one('remote') === 'true') { selected.remote = ['true']; qs.set('remote', 'true'); }
  if (one('salaryMin')) qs.set('salaryMin', one('salaryMin'));

  const [found, me] = await Promise.all([publicApi<Result>(`/jobs?${qs}`, 30), getMe()]);
  const seeker = me?.role === 'seeker';
  // Seekers: every role's match score; with ?match=N the list becomes roles at N%+, best first (same filters, no text query).
  const minMatch = seeker ? Math.min(95, Math.max(0, Number(one('match')) || 0)) : 0;
  const mq = new URLSearchParams(qs); mq.delete('q'); mq.delete('sort'); mq.set('min', String(minMatch));
  type Matches = { items: (PublicJob & { match: number })[]; total: number; scores: number[]; byId: Record<string, number> };
  const matches = seeker ? await api<Matches>(`/me/matches?${mq}`).catch(() => null) : null;
  const res: Result | null = minMatch && matches ? { items: matches.items, total: matches.total, page, pageSize: PER, facets: found?.facets ?? { country: [], level: [], func: [], industry: [] } } : found;
  const applied = new Set<string>(seeker ? (await api<{ job: { id: string } }[]>('/me/applications').catch(() => [])).map((a) => a.job.id) : []);
  const items = res?.items ?? []; const total = res?.total ?? 0; const pages = Math.max(1, Math.ceil(total / PER));
  const f = res?.facets;
  const opts = (fs: Facet[] | undefined, label: (v: string) => string) => (fs ?? []).filter((x) => x.value).map((x) => ({ value: x.value, label: label(x.value), n: x.n }));
  const groups: FacetGroup[] = [
    { key: 'level', title: 'Level', options: ['leadership', 'senior', 'mid', 'entry'].map((v) => ({ value: v, label: LEVEL_LABEL[v], n: f?.level.find((x) => x.value === v)?.n ?? 0 })) },
    { key: 'country', title: 'Location', options: opts(f?.country, (v) => COUNTRY_LABEL[v] ?? v) },
    { key: 'func', title: 'Function', options: opts(f?.func, (v) => v) },
    { key: 'remote', title: 'Work mode', options: [{ value: 'true', label: 'Remote' }] },
    { key: 'type', title: 'Job type', options: Object.entries(TYPE_LABEL).slice(0, 3).map(([value, label]) => ({ value, label })) },
    { key: 'industry', title: 'Industry', options: opts(f?.industry, (v) => v) },
  ];
  const chips: [string, string, string][] = [];
  for (const k of [...LIST_KEYS, 'remote']) for (const v of selected[k] ?? []) chips.push([k, v, k === 'level' ? LEVEL_LABEL[v] : k === 'country' ? COUNTRY_LABEL[v] ?? v : k === 'type' ? TYPE_LABEL[v] ?? v : k === 'remote' ? 'Remote' : v]);
  const without = (k: string, v?: string) => {
    const p = new URLSearchParams(); for (const [key, val] of Object.entries(sp)) if (typeof val === 'string' && key !== 'page') p.set(key, val);
    if (v === undefined) p.delete(k); else { const rest = (p.get(k) ?? '').split(',').filter((x) => x && x !== v); rest.length ? p.set(k, rest.join(',')) : p.delete(k); }
    return `/jobs${p.size ? `?${p}` : ''}`;
  };
  const pageHref = (n: number) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(sp)) if (typeof v === 'string') p.set(k, v); p.set('page', String(n)); return `/jobs?${p}`; };

  return <>
    <section className="ph"><div className="wrap">
      <div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><span>{t('Find Jobs')}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 16, flexWrap: 'wrap' }}><h1>{t('Curated roles across the GCC')}</h1>
        <Link href="/dashboard/discover" className="btn btn-o btn-sm swipe-cta"><span className="swipe-ico" aria-hidden><i /><i /></span>{t('Swipe mode')}</Link></div>
      <p className="lede">{t('Roles at every level across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait. Some employers stay confidential until shortlist, positioned for the candidates we represent.')}</p>
      <SearchBar q={q} />
    </div></section>
    <section className="wrap jl-g">
      <Filters groups={groups} selected={selected} pk={!!one('salaryMin')} />
      <div className={seeker ? undefined : 'jl-guest'}>
        <div className="oneclick">
          {seeker ? <><span className="oc-ic"><Ck /></span><div><b>{t('One-click apply is on.')}</b><span>{t('Your CV, notice period and preferences are attached to every application automatically.')}</span></div><div className="oc-a"><Link href="/dashboard/profile" className="btn btn-o btn-sm">{t('Edit profile')}</Link></div></>
            : <><span className="oc-ic"><Bolt /></span><div><b>{t('Fill in your details once. Apply to any role in one click.')}</b><span>{t('Create a free profile with your CV, notice period and target markets, and every application after that takes a single tap.')}</span></div><div className="oc-a"><Link href="/sign-up" className="btn btn-g btn-sm">{t('Create free profile')}</Link><Link href="/sign-in" className="btn btn-o btn-sm">{t('Sign in')}</Link></div></>}
        </div>
        <MatchFilter value={minMatch} scores={matches?.scores ?? []} signedIn={seeker} />
        <div className="lbar"><span className="res"><b className="num">{total}</b> {t('roles')}{q && !minMatch && <> {t('for')} “{q}”</>}{minMatch > 0 && <> {t('at')} {minMatch}%+ {t('match')}</>}</span><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><FiltersButton />{!minMatch && <SortSelect value={sort} />}</div></div>
        <div className="chips-on">
          {chips.map(([k, v, label]) => <Link key={k + v} className="chip-x" href={without(k, v)} scroll={false}>{t(label)}<i>×</i></Link>)}
          {q && <Link className="chip-x" href={without('q')} scroll={false}>“{q}”<i>×</i></Link>}
        </div>
        <div style={{ marginTop: 8 }}>
          {items.length ? items.map((j, k) => <ListRow key={j.id} j={j} k={k} t={t} locale={locale}
            action={<>{matches?.byId[j.id] !== undefined && <span className="jm num" style={{ ['--p' as string]: matches.byId[j.id] }} title={t('How well this matches you')}>{matches.byId[j.id]}%</span>}<ApplyButton jobId={j.id} title={titleOf(j, locale)} sub={`${titleOf(j, locale)} · ${j.employer}`} signedIn={seeker} applied={applied.has(j.id)} /></>} />)
            : <div className="empty"><b>{t(res ? 'No roles match these filters' : 'Jobs are temporarily unavailable')}</b>{t('Remove a filter, or')} <Link href="/upload-cv" style={{ color: 'var(--green-t)', fontWeight: 500 }}>{t('upload your CV')}</Link> {t('and we’ll match you when one opens.')}</div>}
        </div>
        {pages > 1 && <nav className="pager" aria-label={t('Pages')}>
          {page > 1 ? <Link href={pageHref(page - 1)} aria-label={t('Previous page')}>{t('←')}</Link> : <button disabled aria-label={t('Previous page')}>{t('←')}</button>}
          {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2).map((n) => <Link key={n} href={pageHref(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link>)}
          {page < pages ? <Link href={pageHref(page + 1)} aria-label={t('Next page')}>{t('→')}</Link> : <button disabled aria-label={t('Next page')}>{t('→')}</button>}
        </nav>}
      </div>
    </section>
  </>;
}
