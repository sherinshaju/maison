import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { BranchSwitcher } from '@/components/admin/BranchSwitcher';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { getBranchProducts, pickBranch } from '@/features/branch-menu/api/getBranchProducts';
import { AvailabilityBoard } from '@/features/branch-menu/components/AvailabilityBoard';

export const metadata = { title: 'Availability' };

type Props = { searchParams: Promise<{ branch?: string }> };

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('availability.edit')) return <Forbidden what="Availability" />;
  const { branch: requested } = await searchParams;
  const branch = pickBranch(user.branches, requested);
  if (!branch) return <Forbidden what="Availability" />;
  const rows = await getBranchProducts(branch.id);
  return (
    <>
      <PageHeader title="Availability" description="Mark items sold out or available. Only this branch’s menu changes, within seconds."
        actions={<BranchSwitcher branches={user.branches} value={branch.id} />} />
      <AvailabilityBoard key={branch.id} branchId={branch.id} branchName={branch.name} rows={rows} />
    </>
  );
}

export default function AvailabilityPage(props: Props) {
  return (
    <Suspense fallback={<div className="space-y-3"><Skeleton className="h-12 w-60" /><div className="grid gap-2 md:grid-cols-2">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div></div>}>
      <Content {...props} />
    </Suspense>
  );
}
