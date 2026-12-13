import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { toFils } from '@/lib/format/money';
import { aedPrice } from '@/lib/validation';

// Pure helpers for the Branch menu & pricing screen (spec §7, S2.4).

export type PricingChange =
  | { kind: 'price'; productIds: string[]; price: string | null }
  | { kind: 'assign'; productIds: string[]; assigned: boolean }
  | { kind: 'available'; productIds: string[]; available: boolean };

/** Applies a change to the rows the way the server will, for optimistic updates. */
export function applyChange(rows: BranchProductRow[], change: PricingChange): BranchProductRow[] {
  const ids = new Set(change.productIds);
  const now = new Date().toISOString();
  return rows.map((r) => {
    if (!ids.has(r.productId)) return r;
    switch (change.kind) {
      case 'price':
        // Only existing branch rows can hold a price (setBranchPrice updates, never inserts).
        return r.assignedRow ? { ...r, customPrice: change.price, updatedAt: now } : r;
      case 'assign':
        return { ...r, isAssigned: change.assigned, assignedRow: true, isAvailable: r.assignedRow ? r.isAvailable : true, updatedAt: now };
      case 'available':
        return r.isAssigned ? { ...r, isAvailable: change.available, updatedAt: now } : r;
    }
  });
}

export type PricingSummary = { onMenu: number; custom: number; soldOut: number; total: number };

/** "X on menu · Y custom prices · Z sold out" */
export function pricingSummary(rows: BranchProductRow[]): PricingSummary {
  let onMenu = 0;
  let custom = 0;
  let soldOut = 0;
  for (const r of rows) {
    if (r.isAssigned) onMenu += 1;
    if (r.isAssigned && r.customPrice !== null) custom += 1;
    if (r.isAssigned && !r.isAvailable) soldOut += 1;
  }
  return { onMenu, custom, soldOut, total: rows.length };
}

export function summaryText(s: PricingSummary): string {
  return `${s.onMenu} on menu · ${s.custom} custom ${s.custom === 1 ? 'price' : 'prices'} · ${s.soldOut} sold out`;
}

/** Filters by name (EN/AR) or category and groups by category, keeping the loader's order. */
export function groupRows(rows: BranchProductRow[], query: string): [string, BranchProductRow[]][] {
  const q = query.trim().toLowerCase();
  const map = new Map<string, BranchProductRow[]>();
  for (const r of rows) {
    if (q && !r.name.toLowerCase().includes(q) && !(r.nameAr ?? '').includes(query.trim()) && !r.categoryName.toLowerCase().includes(q)) continue;
    const list = map.get(r.categoryName);
    if (list) list.push(r);
    else map.set(r.categoryName, [r]);
  }
  return [...map.entries()];
}

export type PriceInputResult =
  | { status: 'unchanged' }
  | { status: 'reset' }
  | { status: 'set'; price: string }
  | { status: 'invalid'; message: string };

/**
 * What typing in the branch price box means: empty → use the default price,
 * a valid AED amount → custom price, same amount as now → nothing to save.
 */
export function parsePriceInput(text: string, current: string | null): PriceInputResult {
  const value = text.trim();
  if (!value) return current === null ? { status: 'unchanged' } : { status: 'reset' };
  if (!aedPrice.isValidSync(value)) return { status: 'invalid', message: 'Enter a price like 22 or 22.50' };
  if (current !== null && toFils(current) === toFils(value)) return { status: 'unchanged' };
  return { status: 'set', price: value };
}

/** Rows a price can be saved on: only products that already have a row for this branch. */
export function priceableIds(rows: BranchProductRow[], ids: Iterable<string>): string[] {
  const set = new Set(ids);
  return rows.filter((r) => set.has(r.productId) && r.assignedRow).map((r) => r.productId);
}
