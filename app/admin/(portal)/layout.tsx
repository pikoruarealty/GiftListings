import { AdminShell } from '@/components/admin/shell';
import { requireAdmin } from '@/data/auth/session';

// The frame, not the guard: every page and action calls `requireAdmin` itself.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}
