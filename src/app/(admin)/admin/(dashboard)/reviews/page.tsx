import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { listBranches } from '@/features/branches/api/listBranches';
import { ReviewLinks } from '@/features/reviews/components/ReviewLinks';
import { getAdminUser } from '@/lib/auth/session';

export const metadata = { title: 'Reviews & branch links' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  const canEdit = user.permissions.has('branches.manage') || user.permissions.has('branches.edit_contact');
  if (!canEdit) return <Forbidden what="Reviews & branch links" />;
  const branches = await listBranches();
  return <ReviewLinks branches={branches} canEdit={canEdit} />;
}

export default function ReviewsPage() {
  return (
    <>
      <PageHeader title="Reviews & branch links" description="Each branch’s “Review us on Google” and Directions buttons open these links. Test each one on your phone." />
      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-11 w-full sm:max-w-sm" /><div className="grid gap-3 xl:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-44" />)}</div></div>}>
        <Content />
      </Suspense>
    </>
  );
}
