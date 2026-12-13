import { AuthCard } from '@/features/admin-shell/components/AuthCard';
import { ResetPasswordForm } from '@/features/admin-shell/components/ResetPasswordForm';

export const metadata = { title: 'Reset password' };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Reset your password">
      <ResetPasswordForm />
    </AuthCard>
  );
}
