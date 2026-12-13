import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { listOffers, listProductOptions } from '@/features/offers/api/listOffers';
import { OffersBoard } from '@/features/offers/components/OffersBoard';
import type { PromoAccess } from '@/features/offers/types';

export const metadata = { title: 'Offers & promotions' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  const access: PromoAccess = {
    canGlobal: user.permissions.has('offers.manage_global'),
    canBranch: user.permissions.has('offers.manage_branch'),
    userBranchIds: user.branches.map((b) => b.id),
  };
  if (!access.canGlobal && !access.canBranch) return <Forbidden what="offers" />;
  const [offers, products] = await Promise.all([listOffers(), listProductOptions()]);
  return <OffersBoard offers={offers} products={products} access={access} branches={user.branches} />;
}

export default function OffersPage() {
  return (
    <>
      <PageHeader title="Offers & promotions"
        description="Publish offers to all branches, selected branches or one branch. They start and stop on their own." />
      <Suspense fallback={(
        <div className="space-y-3">
          <Skeleton className="h-11 w-full max-w-md" />
          <Skeleton className="h-9 w-80" />
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36" />)}
        </div>
      )}>
        <Content />
      </Suspense>
    </>
  );
}
