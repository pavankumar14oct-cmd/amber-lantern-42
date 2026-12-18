import { Fragment } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe, publicApi } from '@/lib/api.server';
import type { Deck } from '@/lib/discover';
import { COUNTRIES, COUNTRY_LABEL, type PublicJob } from '@/lib/format';
import { SERVICES } from '@/lib/services';
import { makeT } from '@/lib/t';
import { BodyClass } from '@/components/Shell';
import { INTRO_HTML } from '@/components/intro-html';
import { Discover } from '@/components/dash/Discover';
import { Walkthrough } from '@/components/home/Walkthrough';
import { HeroSearch, ServicesTabs } from '@/components/home/HomeClient';
import { MatchRadar } from '@/components/home/MatchRadar';
import { JoinBand } from '@/components/home/JoinBand';
import { EmployerBand } from '@/components/home/EmployerBand';

type Search = { items: PublicJob[]; total?: number };
/** Shows one word its own slice of a gradient that spans the whole line. */
const slice = (a: number, b: number) => ({ ['--bs' as string]: `${(100 / Math.max(0.01, b - a)).toFixed(1)}%`, ['--bp' as string]: `${(b - a >= 1 ? 0 : (a / (1 - (b - a))) * 100).toFixed(1)}%` });
/** Each word's share of its line (by length), so the navy-to-gold blend runs on from word to word though each word animates alone. */
const blend = (words: string[], i: number) => { const len = (n: number) => words.slice(0, n).join(' ').length, all = len(words.length) || 1; return { ['--b0' as string]: `${Math.round((len(i) / all) * 100)}%`, ['--b1' as string]: `${Math.round((len(i + 1) / all) * 100)}%`, ...slice(len(i) / all, len(i + 1) / all) }; };

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const me = await getMe();
  const seeker = me?.role === 'seeker';
  // Seekers get their own ranked deck; everyone else gets the newest roles.
  const mine = seeker ? await api<Deck>('/me/discover?limit=10').catch(() => null) : null;
  const [all, providers] = await Promise.all([publicApi<Search>('/jobs?sort=newest&pageSize=12'), publicApi<{ google: boolean }>('/auth/providers', 300)]);
  // Search results carry no description, so signed-out cards read each job's public page (cached).
  const open = mine ? [] : await Promise.all((all?.items ?? []).map(async (j) => ({ ...j, ...(await publicApi<PublicJob>(`/jobs/${encodeURIComponent(j.id)}`)) })));
  const deck: Deck = mine ?? { jobs: open.map((j) => ({ ...j, match: 0, reasons: [] })), remaining: 0, hasCv: false };
  const h1a = t('Find the right opportunities,').split(' '), h1b = t('not just job listings.').split(' ');
  return <>
    <BodyClass name="is-home" />
    <div dangerouslySetInnerHTML={{ __html: INTRO_HTML }} />
    <section className="kh" id="kh">
      <div className="wrap kh-in">
        <span className="kh-mark" aria-hidden="true" />
        <h1 aria-label={t('Find the right opportunities, not just job listings.')}>
          <span className="h-a">{h1a.map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="w" aria-hidden="true"><span style={{ ['--d' as string]: `${i * 0.08}s`, ...blend(h1a, i) }}>{w}</span></span></Fragment>)}</span>{' '}
          <span className="h-b">{h1b.map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span aria-hidden="true" style={{ ['--d' as string]: `${0.45 + i * 0.1}s`, ...blend(h1b, i) }}>{w}</span></Fragment>)}</span>
        </h1>
        <HeroSearch countries={COUNTRIES.map((c) => [c, COUNTRY_LABEL[c]])} />
      </div>
      <a className="kh-scroll" href="#how" aria-label={t('Scroll down')}><span /></a>
    </section>

    <Walkthrough signedIn={!!me} />

    {/* No .rvs here: its transform would trap the deck's fixed toast and dialog inside the section. */}
    <section className="wrap ksec" id="swipe"><div className="hsw">
      <div className="hsw-t">
        <p className="kpr-k">{t('Swipe mode')}</p>
        <h2>{t('Swipe right.')}<br /><span>{t('You have applied.')}</span></h2>
        <p>{t('One role at a time. Right to apply with your CV, left to pass. Your recommendations learn from every swipe.')}</p>
        <Link href={seeker ? '/dashboard/discover' : '/sign-up?next=/dashboard/discover'} className="kpr-cta">{t(seeker ? 'Open full swipe mode' : 'Create your profile')} <span className="ar">{t('→')}</span></Link>
      </div>
      <Discover key={me?.id ?? 'guest'} initial={deck} home guest={!mine} />
    </div></section>

    <MatchRadar signedIn={seeker} />

    <section className="wrap ksec rvs" id="services">
      <div className="khd"><h2>{t('Career services')}</h2><Link href="/solutions">{t('Compare all')} <span className="ar">{t('→')}</span></Link></div>
      <ServicesTabs services={SERVICES} />
    </section>

    {!me && <JoinBand google={!!providers?.google} />}

    <EmployerBand t={t} />
  </>;
}
