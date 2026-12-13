import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { listBanners } from '@/features/banners/api/listBanners';
import { BannersBoard } from '@/features/banners/components/BannersBoard';
import type { PromoAccess } from '@/features/offers';

export const metadata = { title: 'Banners' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  const access: PromoAccess = {
    canGlobal: user.permissions.has('banners.manage_global'),
    canBranch: user.permissions.has('banners.manage_branch'),
    userBranchIds: user.branches.map((b) => b.id),
  };
  if (!access.canGlobal && !access.canBranch) return <Forbidden what="banners" />;
  const banners = await listBanners();
  return <BannersBoard banners={banners} access={access} branches={user.branches} />;
}

export default function BannersPage() {
  return (
    <>
      <PageHeader title="Banners"
        description="Artwork at the top of the branch menus. Use the arrows to set the order. Expired banners hide on their own." />
      <Suspense fallback={(
        <div className="space-y-3">
          <Skeleton className="h-11 w-full max-w-md" />
          <Skeleton className="h-9 w-80" />
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      )}>
        <Content />
      </Suspense>
    </>
  );
}
