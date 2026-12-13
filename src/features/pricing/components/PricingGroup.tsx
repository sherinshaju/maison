'use client';

import { Table } from '@/components/admin/Display';
import { cn } from '@/components/ui/cn';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { formatAED } from '@/lib/format/money';
import type { PricingApi } from '../hooks/usePricing';
import { AssignedSwitch, AvailableSwitch, BranchPrice, NameCell, PriceChip, Thumb, Updated, type Perms } from './RowParts';

type Props = {
  category: string;
  rows: BranchProductRow[];
  api: PricingApi;
  perms: Perms;
  branchName: string;
  selected: Set<string>;
  onSelect: (ids: string[], on: boolean) => void;
};

function SelectBox({ checked, onChange, label, indeterminate }: { checked: boolean; onChange: (on: boolean) => void; label: string; indeterminate?: boolean }) {
  return (
    <label className="-m-2 grid size-11 cursor-pointer place-items-center">
      <span className="sr-only">{label}</span>
      <input type="checkbox" className="size-[18px] accent-[var(--brand)]" checked={checked}
        ref={(el) => { if (el) el.indeterminate = Boolean(indeterminate); }}
        onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** One category: a table from 768px, cards on phones. */
export function PricingGroup({ category, rows, api, perms, branchName, selected, onSelect }: Props) {
  const ids = rows.map((r) => r.productId);
  const count = ids.filter((id) => selected.has(id)).length;
  const headingId = `pg-${category.replace(/\W+/g, '-')}`;
  const cell = { api, perms, branchName };

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <div className="flex items-center gap-3">
        <SelectBox checked={count === ids.length && ids.length > 0} indeterminate={count > 0 && count < ids.length}
          onChange={(on) => onSelect(ids, on)} label={`Select all in ${category}`} />
        <h2 id={headingId} className="text-[20px]">{category}</h2>
        <span className="text-[13px] text-muted">{rows.length}</span>
      </div>

      <Table className="hidden md:block">
        <thead>
          <tr>
            <th className="w-12"><span className="sr-only">Select</span></th>
            <th>Product</th>
            <th>On menu</th>
            <th>Default price</th>
            <th>Branch price</th>
            <th>Price</th>
            <th>Availability</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.productId} className={cn(selected.has(r.productId) && 'bg-gold-soft/30', !r.isAssigned && 'text-muted')}>
              <td><SelectBox checked={selected.has(r.productId)} onChange={(on) => onSelect([r.productId], on)} label={`Select ${r.name}`} /></td>
              <td><div className="flex items-center gap-3"><Thumb row={r} /><NameCell row={r} /></div></td>
              <td><AssignedSwitch row={r} {...cell} /></td>
              <td className="tabular whitespace-nowrap">{formatAED(r.basePrice)}</td>
              <td><BranchPrice row={r} {...cell} /></td>
              <td><PriceChip row={r} /></td>
              <td><AvailableSwitch row={r} {...cell} /></td>
              <td><Updated row={r} /></td>
            </tr>
          ))}
        </tbody>
      </Table>

      <ul className="grid gap-2 md:hidden">
        {rows.map((r) => (
          <li key={r.productId} className={cn('rounded-[var(--radius-tile)] border border-line bg-surface p-3', selected.has(r.productId) && 'border-gold bg-gold-soft/20')}>
            <div className="flex items-start gap-3">
              <SelectBox checked={selected.has(r.productId)} onChange={(on) => onSelect([r.productId], on)} label={`Select ${r.name}`} />
              <Thumb row={r} className="size-12" />
              <div className="min-w-0 flex-1"><NameCell row={r} /></div>
              <AssignedSwitch row={r} {...cell} />
            </div>
            <div className="mt-3 grid grid-cols-2 items-center gap-x-3 gap-y-2 text-[13px]">
              <span className="text-muted">Default price</span>
              <span className="tabular text-end">{formatAED(r.basePrice)}</span>
              <span className="flex items-center gap-2 text-muted">Branch price <PriceChip row={r} /></span>
              <div className="flex justify-end"><BranchPrice row={r} {...cell} className="w-36" /></div>
              <span className="text-muted">Availability</span>
              <div className="flex justify-end"><AvailableSwitch row={r} {...cell} /></div>
              <span className="text-muted">Updated</span>
              <span className="text-end"><Updated row={r} /></span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
