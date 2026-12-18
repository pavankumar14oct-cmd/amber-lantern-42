import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { makeT } from '@/lib/t';

export const metadata = { title: 'About us' };
export default async function Page({ params }: PageProps<'/[locale]/about'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  return <>
    <section className="ph"><div className="wrap"><div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><span>{t('About us')}</span></div><h1 style={{ maxWidth: '18ch' }}>{t('Built around people who take their careers seriously.')}</h1></div></section>
    <section className="wrap"><div className="about-g">
      <div className="rv"><p>{t('Khaleej Careers was founded in 2021 to support people who are serious about building and growing their careers. What started as a small initiative has grown into a trusted career support platform, working with professionals across MENA and Southeast Asia.')}</p><p>{t('We work with people at different stages. Some are just starting out, some are looking for a change, and others are stepping into senior roles. Wherever someone stands, we give clear and honest support.')}</p><p>{t('Everything we do is practical and personal. We refine resumes, improve LinkedIn profiles, manage applications and prepare candidates for interviews.')}</p></div>
      <div className="figs rv"><div><b>2021</b><span>{t('Founded')}</span></div><div><b>{t('MENA')}</b><span>{t('Region focus')}</span></div><div><b>{t('Senior+')}</b><span>{t('Specialisation')}</span></div></div>
    </div>
    <div className="vals"><div className="rv"><h3>{t('Honest support')}</h3><p>{t('We tell you where you stand, including when a role is not the right fit.')}</p></div><div className="rv"><h3>{t('Positioning over volume')}</h3><p>{t('Fewer, better applications in front of the people who decide.')}</p></div><div className="rv"><h3>{t('Discretion by default')}</h3><p>{t('Your search stays confidential until you choose otherwise.')}</p></div></div>
    <div className="cta-band rv" style={{ marginTop: 72 }}><div><h2>{t('A support system for your next step.')}</h2></div><div className="acts"><Link href="/upload-cv" className="btn btn-g">{t('Upload your CV')}</Link><Link href="/contact" className="btn btn-o">{t('Talk to us')}</Link></div></div>
    </section>
  </>;
}
