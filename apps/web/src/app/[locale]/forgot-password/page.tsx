import { setRequestLocale } from 'next-intl/server';
import { ForgotForm } from '@/components/auth/AuthForms';
export const metadata = { title: 'Reset password' };
export default async function Page({ params }: PageProps<'/[locale]/forgot-password'>) {
  const { locale } = await params; setRequestLocale(locale);
  return <ForgotForm />;
}
