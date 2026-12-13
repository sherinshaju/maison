'use client';

import { useMemo, useState } from 'react';
import { Search, Tags } from 'lucide-react';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { usePricing } from '../hooks/usePricing';
import { groupRows, pricingSummary, summaryText } from '../utils';
import { BulkBar } from './BulkBar';
import { PricingGroup } from './PricingGroup';
import type { Perms } from './RowParts';

type Props = { branchId: string; branchName: string; rows: BranchProductRow[]; perms: Perms };

/** Branch menu & pricing (spec §7.3, S2.4): assignment, branch prices, availability for one branch. */
export function PricingBoard({ branchId, branchName, rows, perms }: Props) {
  const api = usePricing(branchId, rows);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const groups = useMemo(() => groupRows(api.rows, query), [api.rows, query]);
  const summary = pricingSummary(api.rows);

  function onSelect(ids: string[], on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) if (on) next.add(id); else next.delete(id);
      return next;
    });
  }

  if (!rows.length) {
    return <EmptyState icon={Tags} title="No products yet" body="Products appear here once they’re added to the catalogue. Archived products are hidden." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search products or categories" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <p className="text-[13px] text-muted" aria-live="polite">{summaryText(summary)}</p>
      </div>
      {perms.canPrice ? (
        <p className="text-[13px] text-muted">Type a branch price and press Enter. Leave it empty to use the default price.</p>
      ) : null}

      {groups.length ? (
        groups.map(([category, items]) => (
          <PricingGroup key={category} category={category} rows={items} api={api} perms={perms} branchName={branchName}
            selected={selected} onSelect={onSelect} />
        ))
      ) : (
        <EmptyState icon={Search} title="No products match your search" body="Try a different name or category." />
      )}

      <BulkBar selected={selected} rows={api.rows} api={api} perms={perms} branchName={branchName} onClear={() => setSelected(new Set())} />
    </div>
  );
}
