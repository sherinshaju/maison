import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Skeleton } from '@/components/admin/Display';
import { getAdminUser } from '@/lib/auth/session';
import { Dashboard } from '@/features/dashboard/components/Dashboard';

export const metadata = { title: 'Dashboard' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  return <Dashboard user={user} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-12 w-72" /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[84px]" />)}</div><Skeleton className="h-60" /></div>}>
      <Content />
    </Suspense>
  );
}
