import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { Legal } from '@/components/Legal';
import { ContactForm } from '@/components/ContactForm';

export const metadata = { title: 'Complaints' };
export default async function Page({ params }: PageProps<'/[locale]/complaints'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  return <Legal t={t} title="Complaints"><p>{t('Khaleej Careers never charges candidates for job offers. If anyone asked you to pay for a job, or you are unhappy with our service, tell us here. We reply within one working day.')}</p><ContactForm topic="A complaint" /></Legal>;
}
