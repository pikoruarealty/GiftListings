import { AuthCard } from '@/components/admin/auth-card';
import { ActionForm, Field } from '@/components/admin/form';
import { verifyCodeAction } from '@/data/auth/actions';

export const metadata = { title: 'Enter your code' };

export default function CodePage() {
  return (
    <AuthCard title="Enter your code">
      <ActionForm action={verifyCodeAction} submit="Verify">
        <Field
          label="Code"
          name="code"
          autoComplete="one-time-code"
          hint="The 6 digits from your authenticator app, or a backup code."
          required
        />
      </ActionForm>
    </AuthCard>
  );
}
