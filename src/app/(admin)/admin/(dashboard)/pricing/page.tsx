import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { BranchSwitcher } from '@/components/admin/BranchSwitcher';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getBranchProducts, pickBranch } from '@/features/branch-menu/api/getBranchProducts';
import { PricingBoard } from '@/features/pricing/components/PricingBoard';
import { getAdminUser } from '@/lib/auth/session';

export const metadata = { title: 'Branch menu & pricing' };

type Props = { searchParams: Promise<{ branch?: string }> };

const TITLE = 'Branch menu & pricing';
const DESCRIPTION = 'Choose what this branch sells and its prices. Branches without a custom price use the default price.';

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  const perms = {
    canAssign: user.permissions.has('products.manage'),
    canPrice: user.permissions.has('pricing.edit_branch'),
    canAvail: user.permissions.has('availability.edit'),
  };
  if (!perms.canAssign && !perms.canPrice) return <Forbidden what="branch menu & pricing" />;
  const { branch: requested } = await searchParams;
  const branch = pickBranch(user.branches, requested);
  if (!branch) return <Forbidden what="branch menu & pricing" />;
  const rows = await getBranchProducts(branch.id);
  return (
    <>
      <PageHeader title={TITLE} description={DESCRIPTION} actions={<BranchSwitcher branches={user.branches} value={branch.id} />} />
      <PricingBoard key={branch.id} branchId={branch.id} branchName={branch.name} rows={rows} perms={perms} />
    </>
  );
}

export default function PricingPage(props: Props) {
  return (
    <Suspense fallback={(
      <div className="space-y-4">
        <div className="flex justify-between gap-4"><Skeleton className="h-12 w-72" /><Skeleton className="h-11 w-60" /></div>
        <Skeleton className="h-11 w-full sm:max-w-sm" />
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-16" />)}
      </div>
    )}>
      <Content {...props} />
    </Suspense>
  );
}
