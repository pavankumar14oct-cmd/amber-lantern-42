import { setRequestLocale } from 'next-intl/server';
import { api } from '@/lib/api.server';
import { makeT } from '@/lib/t';
import type { Deck, Taste } from '@/lib/discover';
import { Link } from '@/i18n/navigation';
import { Discover } from '@/components/dash/Discover';
import { Up } from '@/components/icons';

export const metadata = { title: 'Discover jobs' };
export default async function Page({ params }: PageProps<'/[locale]/dashboard/discover'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const [deck, taste] = await Promise.all([api<Deck>('/me/discover?limit=10'), api<Taste>('/me/discover/preferences')]);
  // No CV yet: nothing to match on or apply with, so ask for it first. Uploading brings them straight back here.
  if (!deck.hasCv) return <section className="wrap"><div className="dsc-gate"><div className="dsc-gate-c">
    <span className="dsc-gate-i"><Up /></span>
    <h2>{t('Upload your CV to start discovering')}</h2>
    <p>{t('Add your CV and the roles you want, and we pick jobs that fit. Then swipe right to apply, left to pass.')}</p>
    <Link className="btn btn-g" href="/upload-cv?next=/dashboard/discover">{t('Upload your CV')}</Link>
    <small>{t('Private. Never shared without your approval.')}</small>
  </div></div></section>;
  return <>
    <section className="wrap"><Discover initial={deck} taste={taste} /></section>
  </>;
}
