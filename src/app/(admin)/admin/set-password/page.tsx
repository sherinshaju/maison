import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Skeleton } from '@/components/admin/Display';
import { AuthCard } from '@/features/admin-shell/components/AuthCard';
import { SetPasswordForm } from '@/features/admin-shell/components/SetPasswordForm';
import { getAdminUser } from '@/lib/auth/session';

export const metadata = { title: 'Choose your password' };

/** Reads the session, so it streams inside <Suspense> (Cache Components): the frame prerenders. */
async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.mustChangePassword) redirect('/admin');
  return (
    <>
      <p className="-mt-2 mb-5 text-[13px] text-muted">Signed in as {user.email}.</p>
      <SetPasswordForm email={user.email} />
    </>
  );
}

/** First sign-in for people added with a temporary password or an invite link. */
export default function SetPasswordPage() {
  return (
    <AuthCard title="Choose your password" description="Pick a password only you know. It replaces the temporary one.">
      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-4 w-48" /><Skeleton className="h-[72px]" /><Skeleton className="h-[72px]" /><Skeleton className="h-12" /></div>}>
        <Content />
      </Suspense>
    </AuthCard>
  );
}
