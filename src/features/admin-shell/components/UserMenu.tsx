'use client';

import { useRouter } from 'next/navigation';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { LogOut, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';

type Props = { name: string; email: string; role: string; branches: string[] };

export function UserMenu({ name, email, role, branches }: Props) {
  const router = useRouter();
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'M';

  async function signOut() {
    await createClient().auth.signOut();
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <Dropdown.Root>
      <Dropdown.Trigger className="press flex min-h-11 items-center gap-2.5 rounded-full py-1 pe-1 ps-3 transition-colors duration-[var(--dur-fast)] hover:bg-surface-muted" aria-label="Account menu">
        <span className="hidden text-end sm:block">
          <span className="block text-[13px] font-medium leading-tight">{name}</span>
          <span className="block text-[12px] leading-tight text-muted">{role}</span>
        </span>
        <span className="grid size-10 place-items-center rounded-full bg-brand font-display text-[16px] font-semibold text-gold">{initials}</span>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={8}
          className="z-50 w-72 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-[var(--radius-card)] border border-line bg-surface p-2 shadow-[var(--shadow-raised)] data-[state=open]:animate-fade">
          <div className="px-3 py-2">
            <p className="font-medium">{name}</p>
            <p className="truncate text-[13px] text-muted">{email}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-brand"><ShieldCheck className="size-3.5" aria-hidden />{role}</p>
            {branches.length ? <p className="mt-1 text-[12px] text-muted">{branches.join(', ')}</p> : null}
          </div>
          <Dropdown.Separator className="my-1 h-px bg-line" />
          <Dropdown.Item onSelect={signOut}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-3 text-[14px] outline-none data-[highlighted]:bg-surface-muted">
            <LogOut className="size-4" aria-hidden /> Sign out
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
