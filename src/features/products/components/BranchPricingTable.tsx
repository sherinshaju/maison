'use client';

import { useState } from 'react';
import { MapPinned } from 'lucide-react';
import { EmptyState, Panel, Table } from '@/components/admin/Display';
import { Button } from '@/components/ui/Button';
import { formatAED } from '@/lib/format/money';
import { useBranchPricing } from '../hooks/useBranchPricing';
import type { BranchPriceRow } from '../types';
import { BranchPriceCard, BranchPriceTableRow, type Can, type RowProps } from './BranchPriceRows';
import { BulkPriceDialog } from './BulkPriceDialog';

type Props = { productId: string; productName: string; basePrice: string; rows: BranchPriceRow[]; can: Can };

/** Per-product branch pricing (spec §7.3): who uses the default price, who has their own. */
export function BranchPricingTable({ productId, productName, basePrice, rows: serverRows, can }: Props) {
  const { rows, setAssigned, setAvailable, setPrice } = useBranchPricing(productId, productName, serverRows);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);

  const assigned = rows.filter((r) => r.isAssigned);
  const custom = assigned.filter((r) => r.customPrice !== null).length;
  const selectedRows = rows.filter((r) => selected.includes(r.branchId) && r.isAssigned);
  const allSelected = rows.length > 0 && selected.length === rows.length;

  if (!rows.length) {
    return <EmptyState icon={MapPinned} title="No branches yet" body="Add a branch first, then set its prices here." />;
  }

  const rowProps = (row: BranchPriceRow): RowProps => ({
    row, basePrice, productName, can,
    selected: selected.includes(row.branchId),
    onSelect: (on) => setSelected((s) => (on ? [...s, row.branchId] : s.filter((id) => id !== row.branchId))),
    onAssigned: (on) => setAssigned(row.branchId, on),
    onAvailable: (on) => setAvailable(row.branchId, on),
    onPrice: (price) => setPrice([row.branchId], price),
  });

  return (
    <Panel title="Branch prices and availability">
      <p className="mb-4 text-[13px] text-muted" aria-live="polite">
        On {assigned.length} of {rows.length} branch menus · {assigned.length - custom} use the default price ({formatAED(basePrice)}) · {custom} {custom === 1 ? 'has' : 'have'} a custom price.
        {' '}Leave a branch price empty to use the default.
      </p>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setSelected(allSelected ? [] : rows.map((r) => r.branchId))}>
          {allSelected ? 'Clear selection' : 'Select all'}
        </Button>
        {selected.length ? (
          <>
            <span className="text-[13px] text-muted">{selected.length} selected</span>
            <Button variant="secondary" size="sm" disabled={!can.price || !selectedRows.length}
              onClick={() => { setPrice(selectedRows.map((r) => r.branchId), null); setSelected([]); }}>Use default price</Button>
            <Button variant="secondary" size="sm" disabled={!can.price || !selectedRows.length} onClick={() => setBulkOpen(true)}>Set price…</Button>
          </>
        ) : null}
        {!can.price ? <span className="text-[12px] text-muted">Your role can’t change branch prices.</span> : null}
      </div>
      <ul className="space-y-2 md:hidden">
        {rows.map((r) => <BranchPriceCard key={r.branchId} {...rowProps(r)} />)}
      </ul>
      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <th scope="col" className="w-12"><span className="sr-only">Select</span></th>
              <th scope="col">Branch</th>
              <th scope="col">On menu</th>
              <th scope="col">Default price</th>
              <th scope="col">Branch price</th>
              <th scope="col">Price used</th>
              <th scope="col">Available</th>
              <th scope="col">Last updated</th>
            </tr>
          </thead>
          <tbody>{rows.map((r) => <BranchPriceTableRow key={r.branchId} {...rowProps(r)} />)}</tbody>
        </Table>
      </div>
      <BulkPriceDialog open={bulkOpen} onOpenChange={setBulkOpen} defaultPrice={basePrice} branchNames={selectedRows.map((r) => r.branchName)}
        onApply={(price) => { setPrice(selectedRows.map((r) => r.branchId), price); setSelected([]); }} />
    </Panel>
  );
}
