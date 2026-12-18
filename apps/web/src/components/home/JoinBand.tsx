'use client';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { makeT } from '@/lib/t';
import { GoogleG, MailIco } from '@/components/auth/AuthForms';

/** Closing sign-up for visitors: the same first step as the real sign-up page, right on the homepage. */
export function JoinBand({ google }: { google: boolean }) {
  const locale = useLocale(); const t = makeT(locale);
  return <section className="wrap ksec rvs" id="join"><div className="kjn">
    <div className="kjn-t">
      <p className="kpr-k">{t('Your profile')}</p>
      <h2>{t('One profile.')}<br /><span>{t('Every application.')}</span></h2>
      <p>{t('Create it once, in about a minute. Then apply with a swipe or a click, and follow every application in one place.')}</p>
    </div>
    <div className="kjn-c">
      {google && <a className="kjn-b light" href={`/api/auth/google?locale=${locale}&next=${encodeURIComponent('/upload-cv')}`}><GoogleG />{t('Continue with Google')}</a>}
      <Link className="kjn-b" href="/sign-up?next=/upload-cv"><MailIco />{t('Continue with Email')}</Link>
      <p className="kjn-s">{t('Free for job seekers. Already have an account?')} <Link href="/sign-in">{t('Sign in')}</Link></p>
    </div>
  </div></section>;
}
