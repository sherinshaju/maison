'use client';

import { StatusChip } from '@/components/admin/Display';
import { Switch } from '@/components/admin/Switch';
import { formatAED } from '@/lib/format/money';
import { relativeFromNow } from '@/lib/format/date';
import type { BranchPriceRow } from '../types';
import { PriceInput } from './PriceInput';

export type Can = { assign: boolean; price: boolean; availability: boolean };

export type RowProps = {
  row: BranchPriceRow;
  basePrice: string;
  productName: string;
  selected: boolean;
  can: Can;
  onSelect: (on: boolean) => void;
  onAssigned: (on: boolean) => void;
  onAvailable: (on: boolean) => void;
  onPrice: (price: string | null) => void;
};

function PriceChip({ row }: { row: BranchPriceRow }) {
  if (!row.isAssigned) return <StatusChip status="inactive" label="Not on menu" />;
  return <StatusChip status={row.customPrice === null ? 'default' : 'custom'} />;
}

function Select({ row, selected, onSelect }: Pick<RowProps, 'row' | 'selected' | 'onSelect'>) {
  return (
    <label className="grid size-11 cursor-pointer place-items-center">
      <span className="sr-only">Select {row.branchName}</span>
      <input type="checkbox" checked={selected} onChange={(e) => onSelect(e.target.checked)} className="size-[18px] accent-[var(--brand)]" />
    </label>
  );
}

function Updated({ row }: { row: BranchPriceRow }) {
  return <span className="text-[12px] text-muted">{row.updatedAt ? relativeFromNow(row.updatedAt) : 'Never'}</span>;
}

/** Desktop table row. */
export function BranchPriceTableRow(p: RowProps) {
  const { row } = p;
  return (
    <tr className={p.selected ? 'bg-gold-soft/30' : undefined}>
      <td className="w-12 !px-1"><Select row={row} selected={p.selected} onSelect={p.onSelect} /></td>
      <td>
        <p className="font-medium">{row.branchName}</p>
        {row.branchStatus === 'inactive' ? <p className="text-[12px] text-muted">Branch inactive</p> : null}
      </td>
      <td><Switch checked={row.isAssigned} onCheckedChange={p.onAssigned} disabled={!p.can.assign} label={`${p.productName} on the ${row.branchName} menu`} /></td>
      <td className="tabular text-muted">{formatAED(p.basePrice)}</td>
      <td>
        <PriceInput key={`${row.customPrice}`} value={row.customPrice} defaultPrice={p.basePrice} onCommit={p.onPrice}
          disabled={!p.can.price || !row.isAssigned} label={`Branch price at ${row.branchName}`} />
      </td>
      <td><PriceChip row={row} /></td>
      <td>
        <Switch tone="success" checked={row.isAvailable} onCheckedChange={p.onAvailable} disabled={!p.can.availability || !row.isAssigned}
          label={`${p.productName} available at ${row.branchName}`} />
      </td>
      <td><Updated row={row} /></td>
    </tr>
  );
}

/** Phone card. */
export function BranchPriceCard(p: RowProps) {
  const { row } = p;
  return (
    <li className={`rounded-[var(--radius-tile)] border p-3 ${p.selected ? 'border-gold bg-gold-soft/30' : 'border-line bg-surface'}`}>
      <div className="flex items-center gap-2">
        <Select row={row} selected={p.selected} onSelect={p.onSelect} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{row.branchName}</p>
          <p className="text-[12px] text-muted">Updated <Updated row={row} /></p>
        </div>
        <PriceChip row={row} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <span className="text-[13px]">On menu</span>
          <Switch checked={row.isAssigned} onCheckedChange={p.onAssigned} disabled={!p.can.assign} label={`${p.productName} on the ${row.branchName} menu`} />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <span className="text-[13px]">Available</span>
          <Switch tone="success" checked={row.isAvailable} onCheckedChange={p.onAvailable} disabled={!p.can.availability || !row.isAssigned}
            label={`${p.productName} available at ${row.branchName}`} />
        </div>
        <div className="col-span-2 flex items-center justify-between gap-3">
          <span className="text-[13px]">Branch price <span className="text-muted">(default {formatAED(p.basePrice)})</span></span>
          <PriceInput key={`${row.customPrice}`} value={row.customPrice} defaultPrice={p.basePrice} onCommit={p.onPrice}
            disabled={!p.can.price || !row.isAssigned} label={`Branch price at ${row.branchName}`} />
        </div>
      </div>
    </li>
  );
}
