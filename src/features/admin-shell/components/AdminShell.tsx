import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getAdminUser } from '@/lib/auth/session';
import { visibleNav } from '../nav';
import { MobileNav, Sidebar } from './Sidebar';
import { UserMenu } from './UserMenu';

/** Loads the signed-in admin and frames every admin page. Pages still check permissions themselves. */
export async function AdminShell({ children }: { children: ReactNode }) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (user.mustChangePassword) redirect('/admin/set-password');
  if (!user.role) return <NoAccess email={user.email} />;

  const allowed = visibleNav(user.permissions).map((i) => i.href);
  return (
    <div className="flex min-h-dvh">
      <Sidebar allowed={allowed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-[16px] sm:px-6">
          <div className="flex items-center gap-2">
            <MobileNav allowed={allowed} />
            <span className="font-display text-[20px] font-semibold lg:hidden">MSM Menu</span>
          </div>
          <UserMenu name={user.name} email={user.email} role={user.role.name}
            branches={user.isGlobal ? [] : user.branches.map((b) => b.name)} />
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function NoAccess({ email }: { email: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-warning-bg text-warning"><ShieldAlert className="size-7" aria-hidden /></span>
        <h1 className="mt-4 text-[30px]">No access yet</h1>
        <p className="mt-2 text-muted">{email} is signed in but has no role. Ask a Super Admin to give you a role in Users &amp; roles.</p>
        <form action="/admin/sign-out" method="post" className="mt-6">
          <button className="text-brand underline underline-offset-4" type="submit">Sign out</button>
        </form>
      </div>
    </main>
  );
}
