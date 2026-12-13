import { describe, expect, it } from 'vitest';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { applyChange, groupRows, parsePriceInput, priceableIds, pricingSummary, summaryText } from './utils';

const row = (id: string, over: Partial<BranchProductRow> = {}): BranchProductRow => ({
  productId: id, slug: id, name: `Product ${id}`, nameAr: null, categoryId: 'c1', categoryName: 'Coffee', categoryOrder: 1,
  status: 'active', basePrice: '22', customPrice: null, isAssigned: true, isAvailable: true, assignedRow: true,
  updatedAt: null, image: null, ...over,
});

describe('pricingSummary', () => {
  it('counts on-menu, custom-priced and sold-out products for this branch', () => {
    const rows = [
      row('a'),
      row('b', { customPrice: '24' }),
      row('c', { isAvailable: false }),
      row('d', { isAssigned: false, customPrice: '19', isAvailable: false }),
      row('e', { isAssigned: false, assignedRow: false }),
    ];
    const s = pricingSummary(rows);
    expect(s).toEqual({ onMenu: 3, custom: 1, soldOut: 1, total: 5 });
    expect(summaryText(s)).toBe('3 on menu · 1 custom price · 1 sold out');
    expect(summaryText({ ...s, custom: 2 })).toContain('2 custom prices');
  });
});

describe('applyChange', () => {
  it('sets and clears prices only on rows that exist for the branch', () => {
    const rows = [row('a'), row('b', { assignedRow: false, isAssigned: false })];
    const out = applyChange(rows, { kind: 'price', productIds: ['a', 'b'], price: '25' });
    expect(out[0].customPrice).toBe('25');
    expect(out[0].updatedAt).not.toBeNull();
    expect(out[1].customPrice).toBeNull();
    expect(applyChange(out, { kind: 'price', productIds: ['a'], price: null })[0].customPrice).toBeNull();
  });

  it('adds new products as available and keeps existing availability', () => {
    const rows = [row('a', { assignedRow: false, isAssigned: false, isAvailable: false }), row('b', { isAssigned: false, isAvailable: false })];
    const out = applyChange(rows, { kind: 'assign', productIds: ['a', 'b'], assigned: true });
    expect(out[0]).toMatchObject({ isAssigned: true, assignedRow: true, isAvailable: true });
    expect(out[1]).toMatchObject({ isAssigned: true, isAvailable: false });
  });

  it('changes availability only for products on the menu', () => {
    const rows = [row('a'), row('b', { isAssigned: false })];
    const out = applyChange(rows, { kind: 'available', productIds: ['a', 'b'], available: false });
    expect(out[0].isAvailable).toBe(false);
    expect(out[1].isAvailable).toBe(true);
  });
});

describe('parsePriceInput', () => {
  it('empty resets to the default price, or does nothing if already default', () => {
    expect(parsePriceInput('', '24')).toEqual({ status: 'reset' });
    expect(parsePriceInput('  ', null)).toEqual({ status: 'unchanged' });
  });

  it('ignores the same amount written differently', () => {
    expect(parsePriceInput('24.00', '24')).toEqual({ status: 'unchanged' });
    expect(parsePriceInput('24.5', '24.50')).toEqual({ status: 'unchanged' });
  });

  it('accepts AED amounts and rejects anything else', () => {
    expect(parsePriceInput('26.50', '24')).toEqual({ status: 'set', price: '26.50' });
    expect(parsePriceInput('20', null)).toEqual({ status: 'set', price: '20' });
    expect(parsePriceInput('20.555', null).status).toBe('invalid');
    expect(parsePriceInput('-3', null).status).toBe('invalid');
    expect(parsePriceInput('AED 20', null).status).toBe('invalid');
  });
});

describe('groupRows / priceableIds', () => {
  const rows = [row('a'), row('b', { categoryName: 'Tea', name: 'Mint tea', nameAr: 'شاي' }), row('c')];

  it('groups by category in order and filters by name, Arabic name or category', () => {
    expect(groupRows(rows, '').map(([c, list]) => [c, list.length])).toEqual([['Coffee', 2], ['Tea', 1]]);
    expect(groupRows(rows, 'mint').map(([c]) => c)).toEqual(['Tea']);
    expect(groupRows(rows, 'شاي').map(([c]) => c)).toEqual(['Tea']);
    expect(groupRows(rows, 'coffee')[0][1]).toHaveLength(2);
    expect(groupRows(rows, 'zzz')).toEqual([]);
  });

  it('keeps only selected rows that can hold a price', () => {
    const list = [row('a'), row('b', { assignedRow: false })];
    expect(priceableIds(list, ['a', 'b', 'x'])).toEqual(['a']);
  });
});
