import { Suspense } from 'react';
import { AuthCard } from '@/features/admin-shell/components/AuthCard';
import { LoginForm } from '@/features/admin-shell/components/LoginForm';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <AuthCard title="Sign in" description="Use the email your Super Admin invited.">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
