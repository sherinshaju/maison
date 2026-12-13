'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import { Field, Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { aedPrice } from '@/lib/validation';
import type { PricingApi } from '../hooks/usePricing';
import { priceableIds } from '../utils';
import type { Perms } from './RowParts';

type Props = {
  selected: Set<string>;
  rows: BranchProductRow[];
  api: PricingApi;
  perms: Perms;
  branchName: string;
  onClear: () => void;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Sticky actions for the selected products (spec §7.3 bulk actions). */
export function BulkBar({ selected, rows, api, perms, branchName, onClear }: Props) {
  const [priceOpen, setPriceOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ids = [...selected];
  const priceable = priceableIds(rows, ids);
  const skipped = ids.length - priceable.length;

  async function go(task: () => Promise<boolean>) {
    setBusy(true);
    const ok = await task();
    setBusy(false);
    if (ok) onClear();
    return ok;
  }

  if (!ids.length) return null;
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-[var(--radius-card)] border border-line bg-surface p-3 shadow-[var(--shadow-raised)]" role="region" aria-label="Bulk actions">
      <p className="me-auto text-[14px] font-medium" aria-live="polite">{plural(ids.length, 'product', 'products')} selected</p>
      {perms.canPrice ? (
        <>
          <Button variant="secondary" size="sm" className="min-h-11" disabled={busy || !priceable.length}
            onClick={() => void go(() => api.setPrice(priceable, null, `${plural(priceable.length, 'product uses', 'products use')} the default price at ${branchName}`))}>
            Use default price
          </Button>
          <Button variant="secondary" size="sm" className="min-h-11" disabled={busy || !priceable.length} onClick={() => setPriceOpen(true)}>Set price…</Button>
        </>
      ) : null}
      {perms.canAssign ? (
        <>
          <Button variant="secondary" size="sm" className="min-h-11" disabled={busy}
            onClick={() => void go(() => api.setAssigned(ids, true, `${plural(ids.length, 'product', 'products')} added to ${branchName}`))}>
            Add to menu
          </Button>
          <Button variant="secondary" size="sm" className="min-h-11" disabled={busy}
            onClick={() => void go(() => api.setAssigned(ids, false, `${plural(ids.length, 'product', 'products')} removed from ${branchName}`))}>
            Remove from menu
          </Button>
        </>
      ) : null}
      <Button variant="ghost" size="icon" onClick={onClear} aria-label="Clear selection"><X className="size-4" aria-hidden /></Button>
      {priceOpen ? (
        <SetPriceDialog count={priceable.length} skipped={skipped} branchName={branchName} onClose={() => setPriceOpen(false)}
          onSave={(price) => go(() => api.setPrice(priceable, price, `Price saved for ${plural(priceable.length, 'product', 'products')} at ${branchName}`))} />
      ) : null}
    </div>
  );
}

function SetPriceDialog({ count, skipped, branchName, onClose, onSave }: {
  count: number; skipped: number; branchName: string; onClose: () => void; onSave: (price: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = value.trim();
    if (!aedPrice.isValidSync(price) || !price) { setError('Enter a price like 22 or 22.50'); return; }
    setSaving(true);
    const ok = await onSave(price);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }} title="Set branch price" size="sm"
      description={`Applies to ${plural(count, 'product', 'products')} at ${branchName}. Other branches don’t change.`}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="bulk-price" loading={saving}>Save price</Button>
        </>
      )}>
      <form id="bulk-price" noValidate onSubmit={(e) => void submit(e)} className="space-y-3">
        <Field label="Branch price (AED)" error={error ?? undefined}>
          {(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" dir="ltr" autoFocus value={value} invalid={Boolean(error)} placeholder="22.00"
            onChange={(e) => { setValue(e.target.value); setError(null); }} className="tabular" />}
        </Field>
        {skipped ? <p className="text-[13px] text-muted">{plural(skipped, 'selected product isn’t', 'selected products aren’t')} on this branch yet, so {skipped === 1 ? 'it’s' : 'they’re'} skipped. Add {skipped === 1 ? 'it' : 'them'} to the menu first.</p> : null}
      </form>
    </Dialog>
  );
}
