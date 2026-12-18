import { Link } from '@/i18n/navigation';
import type { T } from '@/lib/t';
import { SERVICES } from '@/lib/services';
import { CopyButton } from './Shell';

export function Footer({ t }: { t: T }) {
  const email = 'info@khaleejcareers.com', phone = '+91 90389 70462';
  return <footer><div className="wrap">
    <div className="fx-top">
      <Link href="/" className="fx-logo" aria-label={t('Khaleej Careers home')}><span className="lg-name" aria-hidden="true" /></Link>
      <p>{t('Jobs and career services across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait.')}</p>
    </div>
    <nav className="fx-cols" aria-label={t('Footer')}>
      <div><h5>{t('Job seekers')}</h5><ul><li><Link href="/jobs">{t('Find jobs')}</Link></li><li><Link href="/companies">{t('Companies')}</Link></li><li><Link href="/upload-cv">{t('Upload CV')}</Link></li><li><Link href="/sign-up">{t('Create profile')}</Link></li><li><Link href="/career-advice">{t('Career advice')}</Link></li></ul></div>
      <div><h5>{t('Career solutions')}</h5><ul>{SERVICES.map((s) => <li key={s.id}><Link href={`/solutions/${s.id}`}>{t(s.n)}</Link></li>)}</ul></div>
      <div><h5>{t('Employers')}</h5><ul><li><Link href="/employers">{t('Post a job')}</Link></li><li><Link href="/employers">{t('Search candidates')}</Link></li><li><Link href="/employers">{t('Plans')}</Link></li></ul></div>
      <div><h5>{t('Company')}</h5><ul><li><Link href="/about">{t('About us')}</Link></li><li><Link href="/contact">{t('Contact')}</Link></li><li><Link href="/complaints">{t('Complaints')}</Link></li></ul></div>
      <div><h5>{t('Contact')}</h5><ul className="fx-ct"><li><span dir="ltr">{email}</span> <CopyButton text={email} /></li><li><span dir="ltr">{phone}</span> <CopyButton text={phone} /></li></ul></div>
    </nav>
    <p className="fx-safe">{t('Khaleej Careers never charges candidates for job offers. If anyone asks you to pay for a job,')} <Link href="/complaints">{t('report it to us')}</Link>.</p>
    <div className="fx-b">
      <span>{t('Copyright © 2026 Khaleej Careers. All rights reserved.')}</span>
      <span className="fx-legal"><Link href="/privacy">{t('Privacy Policy')}</Link><Link href="/terms-of-use">{t('Terms of Use')}</Link><Link href="/terms-and-conditions">{t('Terms & Conditions')}</Link></span>
    </div>
  </div></footer>;
}
