import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { PageHead } from '@/components/jobs';
import { ContactForm } from '@/components/ContactForm';
import { CopyButton } from '@/components/Shell';
import { Globe, Mail, Phone } from '@/components/icons';

export const metadata = { title: 'Contact' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/contact'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale); const { topic } = await searchParams;
  return <>
    <PageHead t={t} crumb="Contact" title="Talk to our team" lede="Questions about a role, a service or your search. We usually reply within one working day." />
    <section className="wrap"><div className="ct-g">
      <div className="ct-list">
        <div className="ct-item"><span className="ic"><Mail /></span><div><span>{t('Email')}</span><b dir="ltr">info@khaleejcareers.com</b></div><CopyButton text="info@khaleejcareers.com" className="btn btn-o btn-sm" /></div>
        <div className="ct-item"><span className="ic"><Phone /></span><div><span>{t('Phone')}</span><b dir="ltr">+91 90389 70462</b></div><CopyButton text="+91 90389 70462" className="btn btn-o btn-sm" /></div>
        <div className="ct-item"><span className="ic"><Globe /></span><div><span>{t('Region')}</span><b>{t('GCC · Middle East')}</b></div></div>
      </div>
      <ContactForm topic={typeof topic === 'string' ? topic : undefined} />
    </div></section>
  </>;
}
