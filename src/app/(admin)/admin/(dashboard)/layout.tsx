import { Suspense } from 'react';
import { AdminShell } from '@/features/admin-shell/components/AdminShell';
import { Skeleton } from '@/components/admin/Display';

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh">
      <div className="hidden w-[264px] bg-brand lg:block" />
      <div className="flex-1 space-y-4 p-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
