import { getLocale } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { getMe, type Me } from './api.server';

/** Server-side gate for signed-in areas. The API enforces the same rules; this only avoids rendering an empty shell. */
export async function requireRole(roles: Me['role'][], next: string): Promise<Me> {
  const me = await getMe(); const locale = await getLocale();
  if (!me) return redirect({ href: `/sign-in?next=${encodeURIComponent(next)}`, locale });
  if (!roles.includes(me.role)) return redirect({ href: me.role === 'seeker' ? '/dashboard' : '/staff', locale });
  return me;
}
