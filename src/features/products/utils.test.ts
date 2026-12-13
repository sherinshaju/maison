import { describe, expect, it } from 'vitest';
import {
  autoSlug, branchDiff, buildProductPayload, conflictField, filterProducts, moveItem, normaliseMedia, parseBranchPrice, parseTags, toFormValues, trimPrice,
} from './utils';
import type { ProductDetail, ProductListItem } from './types';

const CAT = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('autoSlug', () => {
  it('follows the English name until the slug is edited', () => {
    expect(autoSlug('Iced Spanish Latté', false, '')).toBe('iced-spanish-latte');
    expect(autoSlug('Iced Spanish Latté', true, 'my-own')).toBe('my-own');
  });
});

describe('parseTags', () => {
  it('trims, lowercases and de-duplicates', () => {
    expect(parseTags(' Coffee, hot,, coffee ,Seasonal ')).toEqual(['coffee', 'hot', 'seasonal']);
    expect(parseTags('')).toEqual([]);
  });
});

describe('normaliseMedia / moveItem', () => {
  it('keeps exactly one primary, defaulting to the first', () => {
    expect(normaliseMedia([{ is_primary: false }, { is_primary: false }]).map((m) => m.is_primary)).toEqual([true, false]);
    expect(normaliseMedia([{ is_primary: false }, { is_primary: true }, { is_primary: true }]).map((m) => m.is_primary)).toEqual([false, true, false]);
    expect(normaliseMedia([])).toEqual([]);
  });
  it('moves items up and down within bounds', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('buildProductPayload', () => {
  const base = { ...toFormValues(null), name_en: ' Latte ', category_id: CAT, slug: 'latte', base_price: '23', tags: 'Coffee, coffee' };

  it('writes English, and Arabic only when named', () => {
    const p = buildProductPayload(base);
    expect(p.translations).toEqual([{ locale: 'en', name: 'Latte', short_description: null, description: null }]);
    expect(p.removeArabic).toBe(true);
    const withAr = buildProductPayload({ ...base, name_ar: 'لاتيه', description_ar: ' حليب ' });
    expect(withAr.translations[1]).toEqual({ locale: 'ar', name: 'لاتيه', short_description: null, description: 'حليب' });
    expect(withAr.removeArabic).toBe(false);
  });

  it('maps product columns, keeps the price a string and never includes branch overrides', () => {
    const p = buildProductPayload({ ...base, sku: ' ', is_featured: true });
    expect(p.product).toEqual({ category_id: CAT, slug: 'latte', sku: null, base_price: '23', status: 'draft', is_featured: true, tags: ['coffee'] });
    expect(Object.keys(p.product)).not.toContain('custom_price');
  });

  it('orders media, removes duplicates and keeps one primary', () => {
    const a = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const b = '1f8fad5b-d9cb-469f-a165-70867728950e';
    const p = buildProductPayload({ ...base, media: [{ media_id: a, is_primary: false }, { media_id: b, is_primary: false }, { media_id: a, is_primary: true }] });
    expect(p.media).toEqual([{ media_id: a, is_primary: true, display_order: 0 }, { media_id: b, is_primary: false, display_order: 1 }]);
  });
});

describe('conflictField', () => {
  it('maps unique violations to the right field', () => {
    expect(conflictField({ code: '23505', message: 'duplicate key value violates unique constraint "products_slug_key"' })).toBe('slug');
    expect(conflictField({ code: '23505', message: 'duplicate key value violates unique constraint "products_sku_key"' })).toBe('sku');
    expect(conflictField({ code: '23503' })).toBeNull();
  });
});

describe('branchDiff', () => {
  it('lists branches to add and to remove', () => {
    expect(branchDiff(['a', 'b'], ['b', 'c'])).toEqual({ add: ['c'], remove: ['a'] });
    expect(branchDiff([], [])).toEqual({ add: [], remove: [] });
  });
});

describe('parseBranchPrice', () => {
  it('empty means default price', () => {
    expect(parseBranchPrice('', '24.00')).toEqual({ kind: 'set', price: null });
    expect(parseBranchPrice(' ', null)).toEqual({ kind: 'unchanged' });
  });
  it('ignores the same amount and rejects bad input', () => {
    expect(parseBranchPrice('24', '24.00')).toEqual({ kind: 'unchanged' });
    expect(parseBranchPrice('24.5', '24.00')).toEqual({ kind: 'set', price: '24.5' });
    expect(parseBranchPrice('abc', null)).toEqual({ kind: 'invalid' });
    expect(parseBranchPrice('1.234', null)).toEqual({ kind: 'invalid' });
  });
});

describe('filterProducts', () => {
  const item = (over: Partial<ProductListItem>): ProductListItem => ({
    id: 'x', slug: 'latte', sku: null, name: 'Latte', nameAr: 'لاتيه', categoryId: CAT, categoryName: 'Coffee',
    basePrice: '23', status: 'active', isFeatured: false, branchCount: 7, image: null, ...over,
  });
  const list = [item({ id: '1' }), item({ id: '2', name: 'Old cake', slug: 'old-cake', status: 'archived' }), item({ id: '3', name: 'Mocha', nameAr: 'موكا', slug: 'mocha', sku: 'MC-01', categoryId: 'other' })];
  const f = { query: '', category: '', status: '' as const, showArchived: false };

  it('hides archived by default', () => {
    expect(filterProducts(list, f).map((p) => p.id)).toEqual(['1', '3']);
    expect(filterProducts(list, { ...f, showArchived: true })).toHaveLength(3);
    expect(filterProducts(list, { ...f, status: 'archived' }).map((p) => p.id)).toEqual(['2']);
  });
  it('searches English, Arabic, slug and SKU; filters by category', () => {
    expect(filterProducts(list, { ...f, query: 'mc-01' }).map((p) => p.id)).toEqual(['3']);
    expect(filterProducts(list, { ...f, query: 'لاتيه' }).map((p) => p.id)).toEqual(['1']);
    expect(filterProducts(list, { ...f, category: 'other' }).map((p) => p.id)).toEqual(['3']);
  });
});

describe('toFormValues / trimPrice', () => {
  it('fills the form from a product', () => {
    const p: ProductDetail = {
      id: 'p', slug: 'latte', sku: 'L1', categoryId: CAT, basePrice: '23.00', status: 'active', isFeatured: true, tags: ['coffee', 'hot'],
      en: { name: 'Latte', short_description: null, description: 'Milk' }, ar: null, dietaryLabels: ['vegetarian'], allergens: ['milk'],
      media: [{ id: 'm', is_primary: true, storage_path: 'a', source_url: null, media_type: 'image', alt_en: null }],
    };
    const v = toFormValues(p);
    expect(v).toMatchObject({ name_en: 'Latte', name_ar: '', base_price: '23', tags: 'coffee, hot', media: [{ media_id: 'm', is_primary: true }] });
    expect(trimPrice('22.50')).toBe('22.50');
  });
});
