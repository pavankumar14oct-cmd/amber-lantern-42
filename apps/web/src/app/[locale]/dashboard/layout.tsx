import { DashShell } from '@/components/dash/DashShell';

export default function DashLayout({ children }: LayoutProps<'/[locale]/dashboard'>) {
  return <DashShell back="/dashboard">{children}</DashShell>;
}
