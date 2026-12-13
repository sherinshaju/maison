'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { Select } from './Field';

/** Picks which branch an admin screen works on; kept in the URL (?branch=). */
export function BranchSwitcher({ branches, value }: { branches: { id: string; name: string }[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (branches.length < 2) {
    return (
      <span className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface px-3.5 font-medium">
        <MapPin className="size-4 text-gold" aria-hidden />{branches[0]?.name}
      </span>
    );
  }
  return (
    <label className="relative flex items-center">
      <span className="sr-only">Branch</span>
      <MapPin className="pointer-events-none absolute start-3.5 size-4 text-gold" aria-hidden />
      <Select
        value={value}
        className="min-w-[240px] ps-10 font-medium"
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          next.set('branch', e.target.value);
          router.push(`${pathname}?${next.toString()}`);
        }}
      >
        {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>
    </label>
  );
}
