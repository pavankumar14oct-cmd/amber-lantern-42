import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { makeT } from '@/lib/t';
import type { Deck, Taste } from '@/lib/discover';
import { Discover } from '@/components/dash/Discover';

export const metadata = { title: 'Discover jobs' };
export default async function Page({ params }: PageProps<'/[locale]/dashboard/discover'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const [deck, taste] = await Promise.all([api<Deck>('/me/discover?limit=10'), api<Taste>('/me/discover/preferences')]);
  return <>
    <section className="wrap"><Discover initial={deck} taste={taste} /></section>
  </>;
}
