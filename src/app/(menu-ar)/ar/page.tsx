import { Suspense } from 'react';
import { BranchDirectory } from '@/features/public-menu/components/BranchDirectory';
import { MenuSkeleton } from '@/features/public-menu/components/MenuStates';

export default function Page() {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <BranchDirectory locale="ar" />
    </Suspense>
  );
}
