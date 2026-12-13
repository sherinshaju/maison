'use client';

import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Input, Select } from '@/components/admin/Field';
import { cn } from '@/components/ui/cn';
import { STATUS_FILTERS, type PromoFilters, type ScopeFilter, type StatusFilter } from '../utils/filter';

type Props = {
  filters: PromoFilters;
  onChange: (next: PromoFilters) => void;
  counts: Partial<Record<StatusFilter, number>>;
  searchLabel: string;
  actions?: ReactNode;
};

/** Search, live-status chips and a scope filter for offers and banners. */
export function PromoToolbar({ filters, onChange, counts, searchLabel, actions }: Props) {
  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">{searchLabel}</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder={searchLabel} value={filters.query} className="ps-10"
            onChange={(e) => onChange({ ...filters, query: e.target.value })} />
        </label>
        <label className="sm:w-56">
          <span className="sr-only">Where it shows</span>
          <Select value={filters.scope} onChange={(e) => onChange({ ...filters, scope: e.target.value as ScopeFilter })}>
            <option value="all">All scopes</option>
            <option value="global">Global (all or selected branches)</option>
            <option value="branch">Branch only</option>
          </Select>
        </label>
        {actions ? <div className="flex gap-2 sm:ms-auto">{actions}</div> : null}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map((f) => (
          <button key={f.value} type="button" aria-pressed={filters.status === f.value}
            onClick={() => onChange({ ...filters, status: f.value })}
            className={cn('press inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium sm:h-9',
              filters.status === f.value ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface hover:border-gold/60')}>
            {f.label}
            {counts[f.value] !== undefined ? <span className="tabular opacity-70">{counts[f.value]}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
