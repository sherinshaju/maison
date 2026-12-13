import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { listBranches } from '@/features/branches/api/listBranches';
import { BranchesScreen } from '@/features/branches/components/BranchesScreen';
import { getMenuBase } from '@/features/qr/api/getMenuBase';
import { getAdminUser } from '@/lib/auth/session';

export const metadata = { title: 'Branches' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  const canManage = user.permissions.has('branches.manage');
  const canEditContact = user.permissions.has('branches.edit_contact');
  if (!canManage && !canEditContact) return <Forbidden what="Branches" />;
  const [branches, menuBase] = await Promise.all([listBranches(), getMenuBase()]);
  return <BranchesScreen branches={branches} menuBase={menuBase} canManage={canManage} canEditContact={canEditContact} />;
}

export default function BranchesPage() {
  return (
    <>
      <PageHeader title="Branches" description="Each branch has its own permanent menu link and QR code. Deactivating a branch keeps all its history." />
      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-11 w-full sm:max-w-sm" /><div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56" />)}</div></div>}>
        <Content />
      </Suspense>
    </>
  );
}
