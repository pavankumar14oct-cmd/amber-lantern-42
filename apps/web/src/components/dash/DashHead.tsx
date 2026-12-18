'use client';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { makeT } from '@/lib/t';

// One line on every section saying what it is for. The title itself is for screen readers only: the menu already shows it.
// It lives in the layout, so it appears the moment a section is opened, before its content has loaded.
const PAGES: Record<string, { title: string; line: string }> = {
  '/dashboard/discover': { title: 'Discover', line: 'Jobs picked for you. Apply or pass, and your next matches get sharper.' },
  '/upload-cv': { title: 'Upload your CV', line: 'Two short steps. Your CV, then the roles you want. We match you from there.' },
  '/dashboard/profile': { title: 'Profile & CVs', line: 'Fill in your details once. Every application uses them.' },
  '/dashboard/cv-tools': { title: 'AI CV tools', line: 'Tailor your CV to any job description, write a profile summary and draft a cover email.' },
  '/dashboard/navigator': { title: 'Career Navigator', line: 'Job agents apply to matching roles for you. Agency introductions put your CV in front of recruiters.' },
  '/dashboard/orders': { title: 'Orders & services', line: 'The services you have bought and where each order stands.' },
  '/dashboard/settings': { title: 'Settings', line: 'Choose what we may do for you, your email language and your password.' },
};

/** today and greeting come from the server, so the first paint and the browser always agree on the date. */
export function DashHead({ name, today, greeting }: { name: string; today: string; greeting: string }) {
  const t = makeT(useLocale()); const path = usePathname();
  const page = PAGES[path];
  if (page) return <header className="dx-line"><h1 className="dx-sr">{t(page.title)}</h1><p key={path}>{t(page.line)}</p></header>;
  const order = /^\/dashboard\/orders\/([0-9a-f-]{8})/.exec(path);
  const head = order ? `${t('Order')} ${order[1].toUpperCase()}` : name ? t(`${greeting}, ${name}`) : t('My Dashboard');
  return <header className="dx-head">
    <div className="dx-eye">{order ? <Link href="/dashboard/orders">{t('Orders & services')}</Link> : today}</div>
    <h1 key={head}>{head}</h1>
    {!order && <p>{t('Roles, alerts and updates based on your profile.')}</p>}
  </header>;
}
