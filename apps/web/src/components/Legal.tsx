import { Link } from '@/i18n/navigation';
import type { T } from '@/lib/t';

/** Legal pages: the client supplies the final text (HLD s13). Until then the page says so plainly. */
export function Legal({ t, title, children }: { t: T; title: string; children?: React.ReactNode }) {
  return <section className="wrap legal"><div className="crumb"><Link href="/">{t('Home')}</Link><span>/</span><span>{t(title)}</span></div>
    <h1 style={{ fontSize: 'clamp(32px,4vw,46px)', marginTop: 14 }}>{t(title)}</h1>
    {children ?? <p>{t('This page is being updated. For questions, contact us at info@khaleejcareers.com.')}</p>}
  </section>;
}
