import { redirect } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { AuthCard } from '@/components/admin/auth-card';
import { ActionForm, Field } from '@/components/admin/form';
import { signInAction } from '@/data/auth/actions';
import { adminAvailable, currentAdmin } from '@/data/auth/session';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (!adminAvailable()) {
    return (
      <AuthCard title="Admin is off">
        <p className="text-body-md text-on-surface">
          The admin needs the database. Set DATABASE_URL and restart.
        </p>
      </AuthCard>
    );
  }
  if (await currentAdmin()) redirect('/admin');
  return (
    <AuthCard title="Sign in">
      <ActionForm
        action={signInAction}
        submit="Sign in"
        icon={<LogIn className="size-4" aria-hidden="true" />}
      >
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </ActionForm>
    </AuthCard>
  );
}
