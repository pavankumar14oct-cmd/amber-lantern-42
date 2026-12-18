import { setRequestLocale } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { api } from '@/lib/api.server';
import type { Profile, Resume } from '@/lib/dash';
import { requireRole } from '@/lib/guard';
import { UploadFlow } from '@/components/dash/UploadFlow';
import { safeNext } from '@/lib/nav';

export const metadata = { title: 'Upload your CV' };
export default async function Page({ params, searchParams }: PageProps<'/[locale]/upload-cv'>) {
  const { locale } = await params; setRequestLocale(locale);
  const { next } = await searchParams;
  const back = typeof next === 'string' ? `/upload-cv?next=${encodeURIComponent(next)}` : '/upload-cv';
  await requireRole(['seeker'], back);
  const [p, cvs] = await Promise.all([api<Profile>('/me/profile'), api<Resume[]>('/me/resumes')]);
  // The step-by-step page is for the first CV only. With a CV already in, uploads happen straight from Profile & CVs.
  if (cvs.length) redirect({ href: '/dashboard/profile', locale });
  return <UploadFlow profile={p} hasCv={false} next={typeof next === 'string' ? safeNext(next, '') || undefined : undefined} />;
}
