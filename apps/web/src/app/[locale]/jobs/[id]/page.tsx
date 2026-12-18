import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe, publicApi } from '@/lib/api.server';
import { ago, band, isConfidential, LEVEL_LABEL, place, TYPE_LABEL, type PublicJob } from '@/lib/format';
import { makeT } from '@/lib/t';
import { JobCard, LevelTag, Mark, titleOf } from '@/components/jobs';
import { ApplyButton } from '@/components/jobs-ui/JobsClient';
import { BodyClass } from '@/components/Shell';
import { Lock, Pin } from '@/components/icons';

type P = PageProps<'/[locale]/jobs/[id]'>;
const load = (id: string) => publicApi<PublicJob>(`/jobs/${encodeURIComponent(id)}`, 60);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id, locale } = await params; const j = await load(decodeURIComponent(id));
  if (!j) return { title: 'Role not found' };
  const title = `${titleOf(j, locale)}, ${place(j)}`;
  return { title, description: (locale === 'ar' && j.descriptionAr ? j.descriptionAr : j.description ?? '').slice(0, 155), alternates: { canonical: `/jobs/${encodeURIComponent(j.id)}`, languages: { ar: `/ar/jobs/${encodeURIComponent(j.id)}` } } };
}

/** Plain-text description -> paragraphs, headings ("What you'll do") and bullet lists ("- item"). Never injects HTML. */
function Description({ text, first }: { text: string; first: string }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return <>{blocks.map((b, i) => {
    const lines = b.split('\n'); const bullets = lines.filter((l) => /^\s*[-•*]\s+/.test(l));
    const head = lines.length > 1 && lines[0].length < 60 && !/[.:]$/.test(lines[0]) ? lines[0] : i === 0 ? first : null;
    const body = head && head !== first ? lines.slice(1) : head === first && lines[0] === first ? lines.slice(1) : lines;
    if (bullets.length >= 2) return <div key={i}>{head && <h2>{head}</h2>}<ul>{bullets.map((l, k) => <li key={k}>{l.replace(/^\s*[-•*]\s+/, '')}</li>)}</ul></div>;
    return <div key={i}>{head && <h2>{head}</h2>}<p>{body.join(' ')}</p></div>;
  })}</>;
}

export default async function JobPage({ params }: P) {
  const { locale, id: raw } = await params; setRequestLocale(locale); const t = makeT(locale);
  const id = decodeURIComponent(raw);
  const [j, similar, me] = await Promise.all([load(id), publicApi<PublicJob[]>(`/jobs/${encodeURIComponent(id)}/similar`, 300), getMe()]);
  if (!j) notFound();
  const seeker = me?.role === 'seeker';
  const applied = seeker ? (await api<{ job: { id: string } }[]>('/me/applications').catch(() => [])).some((a) => a.job.id === j.id) : false;
  const b = band(j); const conf = isConfidential(j); const title = titleOf(j, locale);
  const desc = (locale === 'ar' && j.descriptionAr) || j.description || '';
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title, description: desc, datePosted: j.postedAt, validThrough: j.expiresAt,
    employmentType: (j.employmentType ?? 'full-time').toUpperCase().replace('-', '_'),
    hiringOrganization: { '@type': 'Organization', name: conf ? 'Confidential' : j.employer },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.city, addressCountry: j.country } },
    ...(j.remote ? { jobLocationType: 'TELECOMMUTE' } : {}),
    ...(j.salaryMonthlyMin ? { baseSalary: { '@type': 'MonetaryAmount', currency: j.salaryCurrency, value: { '@type': 'QuantitativeValue', minValue: j.salaryMonthlyMin, maxValue: j.salaryMonthlyMax ?? j.salaryMonthlyMin, unitText: 'MONTH' } } } : {}),
  };
  const apply = (big: boolean) => <ApplyButton jobId={j.id} title={title} sub={`${title} · ${conf ? t('Confidential') : j.employer} · ${t(j.city ?? '')}`} signedIn={seeker} applied={applied} big={big} />;
  return <section className="wrap" style={{ paddingTop: 28 }}>
    <BodyClass name="has-bar" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><Link href="/jobs">{t('Find Jobs')}</Link><span>/</span><span>{title}</span></div>
    <div className="jd-g">
      <div>
        <div className="jd-h"><Mark j={j} t={t} /><div><h1>{title}</h1><div className="jd-meta">
          <span className="tag">{conf ? <><Lock width={13} height={13} /> {t('Confidential · Recruiter engaged')}</> : j.employer}</span>
          <LevelTag level={j.level} t={t} /><span className="tag"><Pin /> {place(j)}</span><span className="tag">{t(ago(j.postedAt))}</span>
        </div></div></div>
        <div className="facts num">
          <div><span>{t('Package')}</span><b>{b ? `${b} ${t('/ mo')}` : t('At shortlist')}</b></div>
          <div><span>{t('Function')}</span><b>{t(j.func ?? '—')}</b></div>
          <div><span>{t('Level')}</span><b>{t(LEVEL_LABEL[j.level ?? ''] ?? '—')}</b></div>
          <div><span>{t('Contract')}</span><b>{t(TYPE_LABEL[j.employmentType ?? ''] ?? 'Full-time')}</b></div>
        </div>
        <div className="prose">
          <Description text={desc} first={t('About the role')} />
          <div><h2>{t('What happens after you apply')}</h2><div className="tl">
            <div><i>1</i><p><b>{t('Concierge review · within 48 hours')}</b><span>{t('A Khaleej Careers consultant reviews your profile against the brief.')}</span></p></div>
            <div><i>2</i><p><b>{t('Positioning call · day 3–5')}</b><span>{t('If there’s a fit, we call you to shape how you’re presented.')}</span></p></div>
            <div><i>3</i><p><b>{t('Introduction to the recruiter · week 1–2')}</b><span>{t('We present you directly. Confidential roles are revealed at this stage.')}</span></p></div>
            <div><i>4</i><p><b>{t('Interviews and offer')}</b><span>{t('We stay with you through interviews and negotiation. If it’s not a fit, we tell you.')}</span></p></div>
          </div></div>
          {j.sourceUrl && <p className="small">{t('Originally posted at')} <a href={j.sourceUrl} rel="nofollow noopener" target="_blank">{new URL(j.sourceUrl).hostname}</a></p>}
        </div>
      </div>
      <aside className="apply-card">
        <div><span className="small">{t('Monthly package')}</span><div className="pkg num">{b ?? t('Open for discussion')}</div><span className="small">{t(b ? 'Tax-free, plus allowances' : 'Disclosed at shortlist')}</span></div>
        {apply(true)}
        <div className="concierge"><span className="av">KC</span><span>{t('A dedicated consultant handles your application and replies within 48 hours.')}</span></div>
        <div><div className="row"><span>{t('Location')}</span><b style={{ fontWeight: 500 }}>{place(j)}</b></div><div className="row"><span>{t('Level')}</span><b style={{ fontWeight: 500 }}>{t(LEVEL_LABEL[j.level ?? ''] ?? '')}</b></div><div className="row"><span>{t('Employer')}</span><b style={{ fontWeight: 500 }}>{conf ? t('Confidential') : j.employer}</b></div></div>
      </aside>
    </div>
    <div className="mbar"><div className="num"><b>{b ?? t('Package at shortlist')}</b><small>{t(b ? 'per month' : 'Open for discussion')}</small></div>{apply(false)}</div>
    {!!similar?.length && <div className="sim"><div className="row-h"><h2 style={{ fontSize: 28 }}>{t('Similar roles')}</h2><Link href="/jobs" className="btn btn-o btn-sm">{t('All roles →')}</Link></div>
      <div className="jgrid" style={{ marginTop: 24 }}>{similar.slice(0, 3).map((s) => <JobCard key={s.id} j={s} t={t} locale={locale} />)}</div></div>}
  </section>;
}
