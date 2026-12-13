import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { EmptyState, PageHeader, Skeleton } from '@/components/admin/Display';
import { cn } from '@/components/ui/cn';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getUsersData } from '@/features/users/api/getUsers';
import { PermissionMatrix } from '@/features/users/components/PermissionMatrix';
import { UsersList } from '@/features/users/components/UsersList';
import type { UsersData } from '@/features/users/types';
import { getAdminUser } from '@/lib/auth/session';
import { toAppError } from '@/lib/errors';
import { canInviteUsers } from '@/lib/supabase/admin';

export const metadata = { title: 'Users & roles' };

type Tab = 'people' | 'roles';
type Props = { searchParams: Promise<{ tab?: string }> };

function Tabs({ active }: { active: Tab }) {
  const tabs: [Tab, string, string][] = [['people', 'People', '/admin/users'], ['roles', 'Roles & permissions', '/admin/users?tab=roles']];
  return (
    <nav aria-label="Users sections" className="mb-5 flex gap-1 border-b border-line">
      {tabs.map(([key, label, href]) => (
        <Link key={key} href={href} aria-current={active === key ? 'page' : undefined}
          className={cn('press -mb-px inline-flex h-11 items-center border-b-2 px-4 text-[14px] font-medium transition-colors duration-[var(--dur-fast)]',
            active === key ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink')}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('users.manage')) return <Forbidden what="Users & roles" />;
  const tab: Tab = (await searchParams).tab === 'roles' ? 'roles' : 'people';

  const result = await getUsersData().then(
    (data): { data: UsersData; error: null } => ({ data, error: null }),
    (err: unknown) => ({ data: null, error: toAppError(err).userMessage }),
  );

  return (
    <>
      <Tabs active={tab} />
      {!result.data ? (
        <EmptyState icon={AlertTriangle} title="Couldn’t load users" body={`${result.error} Refresh the page to try again.`} />
      ) : tab === 'roles' ? (
        <PermissionMatrix key={JSON.stringify(result.data.grants)} roles={result.data.roles} permissions={result.data.permissions} grants={result.data.grants} />
      ) : (
        <UsersList users={result.data.users} roles={result.data.roles} branches={user.branches} currentUserId={user.id} canInvite={canInviteUsers()} />
      )}
    </>
  );
}

export default function UsersPage(props: Props) {
  return (
    <>
      <PageHeader title="Users & roles" description="Who can open the admin, what they can change and at which branches." />
      <Suspense fallback={<div className="space-y-3"><Skeleton className="h-11 w-72" />{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
