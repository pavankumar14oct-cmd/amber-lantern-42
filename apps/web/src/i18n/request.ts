import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  // UI strings are keyed by their English text (see lib/t.ts); next-intl handles locale routing and formatting.
  return { locale, messages: {}, timeZone: 'Asia/Dubai' };
});
