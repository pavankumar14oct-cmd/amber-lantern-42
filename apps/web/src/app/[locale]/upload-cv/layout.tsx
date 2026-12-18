import { DashShell } from '@/components/dash/DashShell';

/** Upload CV sits inside the dashboard space: same side menu, same cards. */
export default function UploadLayout({ children }: LayoutProps<'/[locale]/upload-cv'>) {
  return <DashShell back="/upload-cv">{children}</DashShell>;
}
