import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import { band, COUNTRY_LABEL, dateFmt, LEVEL_LABEL } from '@/lib/format';
import { makeT } from '@/lib/t';
import { CountUp, StrengthRing } from '@/components/Motion';
import { reasonText, type DeckJob } from '@/lib/discover';
import { Mark, titleOf } from '@/components/jobs';
import { Tracker } from '@/components/dash/Tracker';
import { ENT_LABEL, strength, type App, type Ent } from '@/lib/dash';
import { getProfile, getQueue, getResumes } from '@/lib/dash.server';

type Need = { key: string; href: string; title: string; sub: string };
// Only function, level and country feed the match score, so only those promise better matches.
const WHY: Record<string, string> = { 'Upload your CV': 'So employers can see your experience', 'Choose your level': 'Improves your matches', 'Choose your job areas': 'Improves your matches', 'Choose target countries': 'Improves your matches', 'Add a phone number': 'So employers can reach you' };
const profileHref = (todo: string) => (todo === 'Upload your CV' ? '/upload-cv' : '/dashboard/profile');

export const metadata = { title: 'My Dashboard' };
export default async function Dashboard({ params }: PageProps<'/[locale]/dashboard'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const [p, apps, ents, cvs, queue, rec, orders] = await Promise.all([
    getProfile(), api<App[]>('/me/applications'), api<Ent[]>('/me/entitlements'), getResumes(), getQueue(),
    api<DeckJob[]>('/me/recommendations?limit=4').catch(() => [] as DeckJob[]),
    api<{ id: string; status: string }[]>('/me/orders').catch(() => []),
  ]);
  const s = strength(p, cvs.length > 0);
  const active = ents.filter((e) => e.status === 'active' && (!e.expiresAt || new Date(e.expiresAt) > new Date()));
  const credits = active.filter((e) => e.kind === 'ai_cv_tailoring').reduce((n, e) => n + ((e.quotaTotal ?? 0) - e.quotaUsed), 0);
  const interviews = apps.filter((a) => a.status === 'interview').length;
  const services = new Set(active.filter((e) => e.kind !== 'ai_cv_tailoring').map((e) => e.kind)).size;
  const match = [p.headline, p.level && LEVEL_LABEL[p.level], ...p.funcs, p.targetCountries.length ? p.targetCountries.map((c) => t(COUNTRY_LABEL[c])).join(locale === 'ar' ? '، ' : ', ') : 'Open to all GCC'].filter(Boolean) as string[];

  // What only the seeker can move forward, most urgent first.
  const needs: Need[] = [
    ...apps.filter((a) => a.status === 'offer' || a.status === 'interview').map((a) => ({ key: a.id, href: `/jobs/${encodeURIComponent(a.job.id)}`, title: a.job.title, sub: t(a.status === 'offer' ? 'You have an offer' : 'You are at interview stage') })),
    ...orders.filter((o) => o.status === 'pending').map((o) => ({ key: o.id, href: `/dashboard/orders/${o.id}`, title: t('Finish your payment'), sub: `${t('Order')} ${o.id.slice(0, 8).toUpperCase()}` })),
    ...s.todo.map((x) => ({ key: x, href: profileHref(x), title: t(x), sub: t(WHY[x] ?? 'Employers look for this') })),
    ...(queue ? [{ key: 'queue', href: '/dashboard/discover', title: t(`New matches to swipe: ${queue}`), sub: t('Swipe right to apply, left to pass') }] : []),
  ];

  return <div className="dx-o">
    <div className="dx-stats">
      <div><span>{t('Applications')}</span><CountUp value={apps.length} /><small>{t(`${interviews} at interview stage`)}</small></div>
      <div><span>{t('New matches')}</span><CountUp value={queue} />{cvs.length ? <Link href="/dashboard/discover">{t('Open Discover')}</Link> : <Link href="/upload-cv?next=/dashboard/discover">{t('Upload your CV to see them')}</Link>}</div>
      <div><span>{t('Active services')}</span><b className="num">{services}</b><Link href="/dashboard/orders">{t('View services')}</Link></div>
      <div><span>{t('CV tailoring credits')}</span><CountUp value={credits} /><Link href="/dashboard/cv-tools">{t('Open CV tools')}</Link></div>
    </div>

    <div className="dx-two">
      <section className="d-card"><div className="d-h"><h2>{t('Needs you')} {needs.length > 0 && <i className="dx-n num">{needs.length}</i>}</h2><span className="small">{t('Next steps to move forward')}</span></div>
        {needs.length ? <div className="dx-needs">{needs.slice(0, 5).map((n) => <Link key={n.key} href={n.href}><span><b>{n.title}</b><small>{n.sub}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></Link>)}</div>
          : <p className="small">{t('You are all set')}. {t('We will show your next step here.')}</p>}
      </section>
      <section className="d-card dx-prof">
        <div className="dx-prof-t">
          <StrengthRing pct={s.pct} />
          <div><h2>{t('Profile strength')}</h2><p className="small">{t(s.pct === 100 ? 'Your profile is complete.' : 'Fill the gaps so employers see the full picture.')}</p></div>
        </div>
        <div className="dx-match"><span>{t('Matching on')}</span><div>{match.map((x) => <b key={x}>{t(x)}</b>)}</div><Link className="dx-link" href="/dashboard/profile">{t('Edit preferences')}</Link></div>
      </section>
    </div>

    <section className="d-card dx-track"><div className="d-h"><h2>{t('Application status')}</h2><Link href="/jobs">{t('Find more roles →')}</Link></div><Tracker apps={apps} /></section>

    <div className="dx-two">
      <section className="d-card"><div className="d-h"><h2>{t('Recommended for you')}</h2><span className="small">{t('Based on your profile and your swipes')}</span></div>
        {rec.map((j) => <Link key={j.id} className="d-rec" href={`/jobs/${encodeURIComponent(j.id)}`}><Mark j={j} t={t} /><div><b>{titleOf(j, locale)}<span className="pct num">{j.match}%</span></b><small>{j.employer} · {t(j.city ?? '')}</small>{j.reasons[0] && <span className="why">{reasonText(j.reasons[0], t)}</span>}</div><span className="num">{band(j) ?? t('On request')}</span></Link>)}
        {!rec.length && <p className="small">{t('Complete your profile to get recommendations.')}</p>}
      </section>
      <div className="dx-col">
        <section className="d-card dsc-teaser"><h2>{t('Swipe through your matches')}</h2><p>{t('One role at a time. Right to apply with your CV, left to pass. Your recommendations learn from every swipe.')}</p><Link href="/dashboard/discover" className="btn btn-w btn-sm">{t('Start discovering')}</Link></section>
        <section className="d-card"><div className="d-h"><h2>{t('Your services')}</h2></div>
          {active.length ? active.map((e) => <div key={e.id} className="d-mini"><b>{t(ENT_LABEL[e.kind] ?? e.kind)}</b><small>{e.quotaTotal != null ? t(`${e.quotaTotal - e.quotaUsed} of ${e.quotaTotal}`) + ' · ' : ''}{e.expiresAt ? `${t('Until')} ${dateFmt(e.expiresAt, locale)}` : t('Active')}</small></div>)
            : <p className="small">{t('No active services yet.')}</p>}
          <Link href="/solutions" className="btn btn-o btn-sm" style={{ marginTop: 12 }}>{t('See career services')}</Link>
        </section>
      </div>
    </div>

    <div className="dx-pair">
      <section className="d-card"><h2>{t('Career Navigator')}</h2><p className="small">{t('Let a job agent apply to matching roles for you, and introduce your CV to recruitment agencies.')}</p><Link href="/dashboard/navigator" className="btn btn-o btn-sm">{t('Open Career Navigator')}</Link></section>
      <section className="d-card"><h2>{t('AI CV tools')}</h2><p className="small">{t('Tailor your CV to any job description, write a profile summary and draft a cover email.')}</p><Link href="/dashboard/cv-tools" className="btn btn-o btn-sm">{t('Open CV tools')}</Link></section>
    </div>
  </div>;
}
