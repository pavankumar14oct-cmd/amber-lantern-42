import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, getMe } from '@/lib/api.server';
import type { Profile } from '@/lib/dash';
import { makeT } from '@/lib/t';
import { Consents, LocalePref } from '@/components/dash/DashClient';

export const metadata = { title: 'Settings' };
export default async function Page({ params }: PageProps<'/[locale]/dashboard/settings'>) {
  const { locale } = await params; setRequestLocale(locale); const t = makeT(locale);
  const [p, me] = await Promise.all([api<Profile>('/me/profile'), getMe()]);
  return <>
    <section className="wrap d-g">
      <div className="d-main"><div className="d-card"><div className="d-h"><h2>{t('Permissions')}</h2><span className="small">{t('You can change these at any time. Each change is recorded.')}</span></div><Consents initial={p.consents} /></div></div>
      <aside className="d-side"><div className="d-card"><div className="d-h"><h2>{t('Account')}</h2></div>
        <p className="small" style={{ marginBottom: 12 }}>{t('Signed in as')} <b dir="ltr">{me?.email}</b></p>
        <LocalePref current={me?.locale ?? 'en'} />
        <p style={{ marginTop: 14 }}><Link href="/forgot-password" className="btn btn-o btn-sm">{t('Change password')}</Link></p>
        <p className="small" style={{ marginTop: 14 }}>{t('To delete your account and data,')} <Link href="/contact">{t('contact us')}</Link>. {t('We confirm within 30 days.')}</p>
      </div></aside>
    </section>
  </>;
}
