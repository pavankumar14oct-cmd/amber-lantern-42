import { requireRole } from '@/lib/guard';
export default async function AdminLayout({ children }: LayoutProps<'/[locale]/staff/admin'>) {
  await requireRole(['admin'], '/staff');
  return children;
}
