import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { makeT } from '@/lib/t';
import { Ck } from '@/components/icons';

export const metadata = { title: 'For employers' };
export default async function Page({ params }: PageProps<'/[locale]/employers'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const plans: [string, string, string[], boolean?][] = [['Job Posting', 'From AED 199 / job', ['Post a job live for 30 days', 'Applicants in your dashboard', 'Screening questions', 'Edit, pause or close anytime']], ['Resume Access', 'From AED 999 / month', ['Search the candidate database', '500 profile unlocks (credits)', 'Contact candidates by email', 'Save searches and shortlists'], true], ['Custom', 'Talk to us', ['Multiple recruiter logins', 'Bulk job posting', 'Company page and branding', 'Dedicated account manager']]];
  return <>
    <section className="ph"><div className="wrap emp-h"><div><div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><span>{t('For Employers')}</span></div><h1>{t('Hire mid-senior and leadership talent across the GCC')}</h1><p className="lede">{t('Tell us about the role. Our team posts it, screens applicants and sends you a shortlist. The self-service employer portal follows in the next phase.')}</p>
      <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}><Link href="/contact?topic=Hiring%20with%20Khaleej%20Careers" className="btn btn-g">{t('Post a job')}</Link><Link href="/contact?topic=Hiring%20with%20Khaleej%20Careers" className="btn btn-o">{t('Request a demo')}</Link></div></div>
      <div className="emp-ui"><div className="d-h"><b>{t('Applicants · SVP – HR')}</b><span className="small">{t('42 total')}</span></div>{([['New', 18], ['Shortlisted', 9], ['Interview', 4], ['Offer', 1]] as [string, number][]).map(([s, n]) => <div key={s} className="emp-row"><span>{t(s)}</span><div className="d-bar"><i style={{ width: `${(n / 18) * 100}%` }} /></div><b className="num">{n}</b></div>)}<div className="emp-cr"><span>{t('Resume credits')}</span><b className="num">412 / 500</b></div></div></div></section>
    <section className="wrap" style={{ paddingTop: 48 }}>
      <div className="emp-f">{[['Post jobs', 'Publish roles to professionals across six GCC markets. Applicants arrive in your dashboard.'], ['Search the database', 'Filter candidates by role, level, location, industry and notice period. Each profile you unlock uses one credit.'], ['Track applicants', 'Move candidates from new to shortlisted, interview and offer. Notes and history stay with each candidate.'], ['Company page', 'Show your company profile, culture and open roles on a branded page.']].map(([a, b]) => <div key={a}><h3>{t(a)}</h3><p>{t(b)}</p></div>)}</div>
      <h2 className="h2" style={{ marginTop: 72 }}>{t('Plans')}</h2>
      <div className="emp-p">{plans.map(([n, p, f, hl]) => <div key={n} className={hl ? 'hl' : ''}><span className="small">{t(n)}</span><b>{t(p)}</b><ul>{f.map((x) => <li key={x}><Ck /><span>{t(x)}</span></li>)}</ul><Link href="/contact?topic=Hiring%20with%20Khaleej%20Careers" className={`btn ${hl ? 'btn-w' : 'btn-o'}`}>{t('Get started')}</Link></div>)}</div>
    </section>
  </>;
}
