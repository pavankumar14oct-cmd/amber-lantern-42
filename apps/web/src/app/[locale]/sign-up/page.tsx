import { setRequestLocale } from 'next-intl/server';
import { AuthCard } from '@/components/auth/AuthForms';
import { publicApi } from '@/lib/api.server';
export const metadata = { title: 'Create profile' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/sign-up'>) {
  const { locale } = await params; setRequestLocale(locale); const { next, error } = await searchParams;
  const providers = await publicApi<{ google: boolean }>('/auth/providers', 300);
  return <AuthCard mode="sign-up" next={typeof next === 'string' ? next : undefined} google={!!providers?.google} error={typeof error === 'string' ? error : undefined} />;
}
