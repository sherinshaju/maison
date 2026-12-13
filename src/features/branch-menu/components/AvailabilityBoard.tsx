'use client';

import { useMemo, useOptimistic, useState, startTransition } from 'react';
import { Search, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import { Switch } from '@/components/admin/Switch';
import { cn } from '@/components/ui/cn';
import { setAvailability } from '../actions';
import type { BranchProductRow } from '../api/getBranchProducts';

type Props = { branchId: string; branchName: string; rows: BranchProductRow[] };

/** One-handed sold-out screen for branch staff (S2.5): big switches, search, grouped by category. */
export function AvailabilityBoard({ branchId, branchName, rows }: Props) {
  const assigned = rows.filter((r) => r.isAssigned && r.status === 'active');
  const [query, setQuery] = useState('');
  const [optimistic, setOptimistic] = useOptimistic(
    assigned,
    (state, change: { productId: string; available: boolean }) =>
      state.map((r) => (r.productId === change.productId ? { ...r, isAvailable: change.available } : r)),
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = optimistic.filter((r) => !q || r.name.toLowerCase().includes(q) || (r.nameAr ?? '').includes(q));
    const map = new Map<string, BranchProductRow[]>();
    for (const r of list) map.set(r.categoryName, [...(map.get(r.categoryName) ?? []), r]);
    return [...map.entries()];
  }, [optimistic, query]);

  const soldOut = optimistic.filter((r) => !r.isAvailable).length;

  function toggle(row: BranchProductRow, available: boolean) {
    startTransition(async () => {
      setOptimistic({ productId: row.productId, available });
      const res = await setAvailability({ branchId, productId: row.productId, available });
      if (res.ok) toast.success(available ? `${row.name} is available at ${branchName}` : `${row.name} marked sold out at ${branchName}`);
      else toast.error(res.message, { description: res.referenceId ? `Reference ${res.referenceId}` : undefined });
    });
  }

  if (!assigned.length) {
    return <EmptyState icon={UtensilsCrossed} title="No products on this branch menu yet" body="Products appear here once they’re published and assigned to this branch." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <p className="text-[13px] text-muted" aria-live="polite">
          {soldOut ? <><span className="font-semibold text-danger">{soldOut} sold out</span> · </> : null}{optimistic.length} on the menu
        </p>
      </div>
      {groups.map(([category, items]) => (
        <section key={category} aria-labelledby={`av-${category}`}>
          <h2 id={`av-${category}`} className="mb-2 text-[20px]">{category}</h2>
          <ul className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
            {items.map((r) => (
              <li key={r.productId}
                className={cn('flex min-h-[64px] items-center justify-between gap-4 rounded-[var(--radius-tile)] border px-4 py-2.5 transition-colors duration-[var(--dur-fast)]',
                  r.isAvailable ? 'border-line bg-surface' : 'border-danger/30 bg-danger-bg/60')}>
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  <p className={cn('text-[12px] font-medium', r.isAvailable ? 'text-success' : 'text-danger')}>{r.isAvailable ? 'Available' : 'Sold out'}</p>
                </div>
                <Switch size="lg" tone="success" checked={r.isAvailable} onCheckedChange={(v) => toggle(r, v)}
                  label={`${r.name} available at ${branchName}`} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
