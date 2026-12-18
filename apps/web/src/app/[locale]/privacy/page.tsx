import { setRequestLocale } from 'next-intl/server';
import { makeT } from '@/lib/t';
import { Legal } from '@/components/Legal';

export const metadata = { title: 'Privacy Policy' };
export default async function Page({ params }: PageProps<'/[locale]/privacy'>) {
  const { locale } = await params; setRequestLocale(locale);
  return <Legal t={makeT(locale)} title="Privacy Policy" />;
}
