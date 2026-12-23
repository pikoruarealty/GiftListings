import { AdminShell } from '@/components/admin/shell';
import { signOutAction } from '@/data/auth/actions';
import { requireAdmin } from '@/data/auth/session';

// The frame, not the guard: every page and action calls `requireAdmin` itself.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <AdminShell email={admin.email} signOut={signOutAction}>
      {children}
    </AdminShell>
  );
}
