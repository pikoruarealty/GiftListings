import { requireAdmin } from '@/data/auth/session';

export default async function AdminHomePage() {
  await requireAdmin();
  return <h1 className="text-headline-lg text-on-surface">Projects</h1>;
}
