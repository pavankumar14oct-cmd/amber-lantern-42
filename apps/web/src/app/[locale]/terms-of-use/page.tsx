import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { Legal } from '@/components/Legal';

export const metadata = { title: 'Terms of Use' };
export default async function Page({ params }: PageProps<'/[locale]/terms-of-use'>) {
  const { locale } = await params; setRequestLocale(locale);
  return <Legal t={makeT(locale)} title="Terms of Use" />;
}
