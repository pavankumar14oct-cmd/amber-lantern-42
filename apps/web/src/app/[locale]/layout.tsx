import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { getMe } from '@/lib/api.server';
import { makeT } from '@/lib/t';
import { Footer } from '@/components/Footer';
import { Header, Reveal, ToastProvider } from '@/components/Shell';
import { INTRO_JS } from '@/components/intro-js';
import { Motion } from '@/components/Motion';
import '../prototype.css';
import '../app.css';
import '../premium.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'Khaleej Careers | Jobs across the GCC', template: '%s | Khaleej Careers' },
  description: 'Find the right opportunities, not just job listings. Jobs at every level across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait.',
  icons: { icon: '/images/logo-mark.svg' },
  // Link previews (WhatsApp, LinkedIn, X...). Each page's own title and description are filled in by Next.
  openGraph: { type: 'website', siteName: 'Khaleej Careers', url: './', images: [{ url: '/images/share-cover.jpg', width: 1200, height: 630, alt: 'Khaleej Careers. Find the right opportunities, not just job listings.' }] },
  twitter: { card: 'summary_large_image', images: ['/images/share-cover.jpg'] },
};
export function generateStaticParams() { return routing.locales.map((locale) => ({ locale })); }

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const me = await getMe();
  const t = makeT(locale);
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400;500&family=Readex+Pro:wght@300;400;500;600&display=swap" />
        <script id="kc-intro" dangerouslySetInnerHTML={{ __html: INTRO_JS }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <ToastProvider>
            <Header me={me && { role: me.role, fullName: me.fullName, email: me.email }} />
            <main id="app"><div className="pg">{children}</div></main>
            <Footer t={t} />
            <Reveal />
            <Motion />
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
