'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { BrandLockup } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { fontStyle } from '@/lib/fonts';
import { NAV } from '../nav';

type Props = { allowed: string[] };

function NavList({ allowed, onNavigate }: Props & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = NAV.filter((i) => allowed.includes(i.href));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
      {groups.map((g) => (
        <div key={g}>
          {g !== 'Home' ? <p className="px-3 pb-1.5 text-[12px] font-medium text-brand-contrast/50">{g}</p> : null}
          <ul className="space-y-0.5">
            {items.filter((i) => i.group === g).map((item) => {
              const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-medium transition-colors duration-[var(--dur-fast)]',
                      active ? 'bg-gold text-brand-deep' : 'text-brand-contrast/85 hover:bg-white/5 hover:text-brand-contrast',
                    )}
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    // The wordmark keeps the brand display face even though the dashboard text is plain.
    <div className="px-5 pb-5 pt-7" style={fontStyle('en', 'brand') as React.CSSProperties}>
      <BrandLockup name="Maison Samira Maatouk" tagline="Menu admin" size="sm" />
      <span className="gold-rule mt-5 block opacity-40" aria-hidden />
    </div>
  );
}

/** Dark green sidebar (reference design) on desktop; drawer on tablet/phone. */
export function Sidebar({ allowed }: Props) {
  return (
    <aside className="on-dark sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col bg-gradient-to-b from-brand to-brand-deep lg:flex">
      <Brand />
      <NavList allowed={allowed} />
    </aside>
  );
}

export function MobileNav({ allowed }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Trigger className="press grid size-11 place-items-center rounded-[var(--radius-control)] text-ink hover:bg-surface-muted lg:hidden" aria-label="Open menu">
        <Menu className="size-5" aria-hidden />
      </RadixDialog.Trigger>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-brand-deep/45 data-[state=open]:animate-fade lg:hidden" />
        <RadixDialog.Content className="on-dark fixed inset-y-0 start-0 z-50 flex w-[86vw] max-w-[300px] flex-col bg-gradient-to-b from-brand to-brand-deep shadow-[var(--shadow-raised)] outline-none data-[state=open]:[animation:slide-in_var(--dur-panel)_var(--ease-drawer)] lg:hidden">
          <RadixDialog.Title className="sr-only">Admin menu</RadixDialog.Title>
          <RadixDialog.Close className="press absolute end-3 top-3 grid size-10 place-items-center rounded-full text-brand-contrast/80 hover:bg-white/10" aria-label="Close menu">
            <X className="size-5" aria-hidden />
          </RadixDialog.Close>
          <Brand />
          <NavList allowed={allowed} onNavigate={() => setOpen(false)} />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
