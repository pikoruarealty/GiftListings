import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/admin/auth-card';
import { AuthenticatorSetup } from '@/components/admin/authenticator-setup';
import { currentAdmin } from '@/data/auth/session';

export const metadata = { title: 'Two-step sign-in' };

export default async function SecurityPage() {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  return (
    <AuthCard title="Two-step sign-in">
      <AuthenticatorSetup alreadyOn={admin.twoFactorEnabled} />
    </AuthCard>
  );
}
