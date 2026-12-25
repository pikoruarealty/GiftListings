import { redirect } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { AuthCard } from '@/components/admin/auth-card';
import { ActionForm, Field } from '@/components/admin/form';
import { Words } from '@/components/admin/page';
import { signInAction } from '@/data/auth/actions';
import { adminAvailable, currentAdmin } from '@/data/auth/session';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (!adminAvailable()) {
    return (
      <AuthCard title="Admin is off">
        <Words>The admin needs the database. Set DATABASE_URL and restart.</Words>
      </AuthCard>
    );
  }
  if (await currentAdmin()) redirect('/admin');
  return (
    <AuthCard title="Sign in">
      <ActionForm action={signInAction} submit="Sign in" icon={<LogIn aria-hidden="true" />}>
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </ActionForm>
      <Words>
        Staff only. You will see people’s names and numbers: use them only to answer what they asked
        or agreed to, do not copy them elsewhere, and report a loss or leak at once. Your access is
        recorded.
      </Words>
    </AuthCard>
  );
}
