import { Link } from '@/i18n/navigation';
import { ago, band, colorOf, initials, isConfidential, LEVEL_LABEL, place, TYPE_LABEL, type PublicJob } from '@/lib/format';
import type { T } from '@/lib/t';
import { Lock, Pin } from './icons';

export const jobHref = (j: { id: string }) => `/jobs/${encodeURIComponent(j.id)}`;
export const titleOf = (j: PublicJob, locale: string) => (locale === 'ar' && j.titleAr) || j.title;

export function Mark({ j, t }: { j: PublicJob; t: T }) {
  return isConfidential(j)
    ? <span className="mark c" title={t('Confidential employer')}><Lock /></span>
    : <span className="mark" style={{ background: colorOf(j.employer) }}>{initials(j.employer)}</span>;
}
export function LevelTag({ level, t }: { level: string | null; t: T }) {
  if (!level) return null;
  return <span className={`tag${level === 'leadership' ? ' au' : ''}`}>{t(LEVEL_LABEL[level] ?? level)}</span>;
}
const employerLine = (j: PublicJob, t: T) => (isConfidential(j) ? t('Confidential · Recruiter engaged') : j.employer);

/** Compact row used on the home page feed. */
export function FeedRow({ j, k, t, locale }: { j: PublicJob; k: number; t: T; locale: string }) {
  const b = band(j);
  return <Link className="kj" href={jobHref(j)} style={{ ['--k' as string]: k }}>
    <Mark j={j} t={t} />
    <span className="kj-t"><b>{titleOf(j, locale)}</b><small>{isConfidential(j) ? t('Confidential employer') : j.employer}</small></span>
    <span className="kj-c">{t(j.city ?? '')}</span>
    <span className="kj-l"><LevelTag level={j.level} t={t} /></span>
    <span className="kj-p num">{b ? <>{b} <small>{t('/ month')}</small></> : <small>{t('On request')}</small>}</span>
    <span className="kj-d">{t(ago(j.postedAt))}</span>
  </Link>;
}

/** Full row on the Find Jobs page. The apply button is a client component passed in. */
export function ListRow({ j, k, t, locale, action }: { j: PublicJob; k: number; t: T; locale: string; action?: React.ReactNode }) {
  const b = band(j);
  return <article className="jrow" style={{ animationDelay: `${k * 35}ms` }}>
    <Mark j={j} t={t} />
    <div style={{ minWidth: 0 }}>
      <h3><Link href={jobHref(j)}>{titleOf(j, locale)}</Link></h3>
      <div className="meta"><span>{employerLine(j, t)}</span><span>·</span><span>{place(j)}</span><span>·</span><span>{t(ago(j.postedAt))}</span></div>
      <div className="tgs"><LevelTag level={j.level} t={t} />{j.func && <span className="tag">{t(j.func)}</span>}{j.remote && <span className="tag">{t('Remote')}</span>}{j.employmentType && j.employmentType !== 'full-time' && <span className="tag">{t(TYPE_LABEL[j.employmentType] ?? j.employmentType)}</span>}</div>
    </div>
    <div className="pk num"><b>{b ?? t('Disclosed at shortlist')}</b><small>{t(b ? 'per month' : 'Open for discussion')}</small></div>
    <div className="act">{action}</div>
  </article>;
}

export function JobCard({ j, t, locale }: { j: PublicJob; t: T; locale: string }) {
  const b = band(j);
  return <Link className="jcard rv" href={jobHref(j)}>
    <div className="top"><Mark j={j} t={t} /></div>
    <div><h3>{titleOf(j, locale)}</h3><div className="co">{employerLine(j, t)}</div></div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><LevelTag level={j.level} t={t} /><span className="tag"><Pin /> {t(j.city ?? '')}</span></div>
    <div className="ft"><div className="pk num"><b>{b ?? t('Disclosed at shortlist')}</b><small>{t(b ? 'per month, tax-free' : 'Package open for discussion')}</small></div><small className="small">{t(ago(j.postedAt))}</small></div>
  </Link>;
}

export function PageHead({ crumb, title, lede, t, parents = [] }: { crumb: string; title: string; lede?: string; t: T; parents?: [string, string][] }) {
  return <section className="ph"><div className="wrap">
    <div className="crumb"><Link href="/">{t('Home')}</Link>{parents.map(([h, l]) => <span key={h} style={{ display: 'contents' }}><span>/</span><Link href={h}>{t(l)}</Link></span>)}<span>/</span><span>{t(crumb)}</span></div>
    <h1>{t(title)}</h1>{lede && <p className="lede">{t(lede)}</p>}
  </div></section>;
}
