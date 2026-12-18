import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { Legal } from '@/components/Legal';

export const metadata = { title: 'Terms & Conditions' };
export default async function Page({ params }: PageProps<'/[locale]/terms-and-conditions'>) {
  const { locale } = await params; setRequestLocale(locale);
  return <Legal t={makeT(locale)} title="Terms & Conditions" />;
}
