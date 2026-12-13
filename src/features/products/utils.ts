import { toFils } from '@/lib/format/money';
import { emptyToNull, slugify } from '@/lib/validation';
import type { ProductFormValues, ProductMediaInput } from './schemas';
import type { ProductDetail, ProductListItem, ProductMediaEntry, ProductStatus } from './types';

/** The slug follows the English name until the user types their own. */
export function autoSlug(name: string, edited: boolean, current: string): string {
  return edited ? current : slugify(name);
}

/** "Coffee, hot,  coffee" → ["coffee", "hot"] (lowercase, unique, max 12 × 30 chars). */
export function parseTags(text: string | null | undefined): string[] {
  const out: string[] = [];
  for (const raw of (text ?? '').split(',')) {
    const tag = raw.trim().toLowerCase().slice(0, 30);
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out.slice(0, 12);
}

/** Keeps exactly one main photo when there is any media: the chosen one, else the first. */
export function normaliseMedia<T extends { is_primary: boolean }>(list: T[]): T[] {
  const primary = Math.max(0, list.findIndex((m) => m.is_primary));
  return list.map((m, i) => ({ ...m, is_primary: i === primary }));
}

/** Moves an item up (-1) or down (+1); out-of-range moves return the list unchanged. */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export type ProductPayload = {
  product: { category_id: string; slug: string; sku: string | null; base_price: string; status: ProductStatus; is_featured: boolean; tags: string[] };
  translations: { locale: 'en' | 'ar'; name: string; short_description: string | null; description: string | null }[];
  removeArabic: boolean;
  dietaryLabels: string[];
  allergens: string[];
  media: { media_id: string; is_primary: boolean; display_order: number }[];
};

/** Turns validated form values into the rows the save action writes. */
export function buildProductPayload(v: ProductFormValues): ProductPayload {
  const translations: ProductPayload['translations'] = [{
    locale: 'en', name: v.name_en.trim(),
    short_description: emptyToNull(v.short_description_en), description: emptyToNull(v.description_en),
  }];
  const arName = emptyToNull(v.name_ar);
  if (arName) {
    translations.push({ locale: 'ar', name: arName, short_description: emptyToNull(v.short_description_ar), description: emptyToNull(v.description_ar) });
  }
  const seen = new Set<string>();
  const media = normaliseMedia((v.media as ProductMediaInput[]).filter((m) => !seen.has(m.media_id) && seen.add(m.media_id)))
    .map((m, i) => ({ media_id: m.media_id, is_primary: m.is_primary, display_order: i }));
  return {
    product: {
      category_id: v.category_id, slug: v.slug.trim().toLowerCase(), sku: emptyToNull(v.sku),
      base_price: v.base_price, status: v.status, is_featured: Boolean(v.is_featured), tags: parseTags(v.tags),
    },
    translations,
    removeArabic: !arName,
    dietaryLabels: [...new Set(v.dietary_labels)],
    allergens: [...new Set(v.allergens)],
    media,
  };
}

/** Which unique field a Postgres 23505 error is about, from its constraint name or message. */
export function conflictField(err: { code?: string; message?: string; details?: string } | null | undefined): 'slug' | 'sku' | null {
  if (err?.code !== '23505') return null;
  const text = `${err.message ?? ''} ${err.details ?? ''}`;
  if (/sku/i.test(text)) return 'sku';
  return 'slug';
}

/** Which branches to add and which to remove to reach `next` from `current`. */
export function branchDiff(current: string[], next: string[]): { add: string[]; remove: string[] } {
  const cur = new Set(current);
  const nxt = new Set(next);
  return { add: [...nxt].filter((id) => !cur.has(id)), remove: [...cur].filter((id) => !nxt.has(id)) };
}

export type ProductFilters = { query: string; category: string; status: '' | ProductStatus; showArchived: boolean };

export function filterProducts(list: ProductListItem[], f: ProductFilters): ProductListItem[] {
  const q = f.query.trim().toLowerCase();
  return list.filter((p) =>
    (f.showArchived || p.status !== 'archived' || f.status === 'archived') &&
    (!f.category || p.categoryId === f.category) &&
    (!f.status || p.status === f.status) &&
    (!q || [p.name, p.slug, p.sku ?? ''].some((v) => v.toLowerCase().includes(q)) || (p.nameAr ?? '').includes(f.query.trim())));
}

/** Form values for a new product or an existing one. */
export function toFormValues(p: ProductDetail | null, defaults: { categoryId?: string } = {}): ProductFormValues {
  return {
    name_en: p?.en.name ?? '',
    name_ar: p?.ar?.name ?? '',
    short_description_en: p?.en.short_description ?? '',
    short_description_ar: p?.ar?.short_description ?? '',
    description_en: p?.en.description ?? '',
    description_ar: p?.ar?.description ?? '',
    category_id: p?.categoryId ?? defaults.categoryId ?? '',
    slug: p?.slug ?? '',
    sku: p?.sku ?? '',
    base_price: p ? trimPrice(p.basePrice) : '',
    status: p?.status ?? 'draft',
    is_featured: p?.isFeatured ?? false,
    tags: (p?.tags ?? []).join(', '),
    dietary_labels: p?.dietaryLabels ?? [],
    allergens: p?.allergens ?? [],
    media: (p?.media ?? []).map((m) => ({ media_id: m.id, is_primary: m.is_primary })),
  };
}

/** "22.00" → "22", "22.50" → "22.50" (what people type). */
export function trimPrice(value: string | number): string {
  const text = String(value);
  return text.endsWith('.00') ? text.slice(0, -3) : text;
}

const PRICE = /^\d{1,5}(\.\d{1,2})?$/;

/**
 * Reads the inline branch price box: empty = back to the default price (null),
 * same amount as now = nothing to save, otherwise a new custom price.
 */
export function parseBranchPrice(text: string, current: string | null):
  { kind: 'unchanged' } | { kind: 'invalid' } | { kind: 'set'; price: string | null } {
  const value = text.trim();
  if (!value) return current === null ? { kind: 'unchanged' } : { kind: 'set', price: null };
  if (!PRICE.test(value)) return { kind: 'invalid' };
  if (current !== null && toFils(value) === toFils(current)) return { kind: 'unchanged' };
  return { kind: 'set', price: value };
}

export function mediaInputs(entries: ProductMediaEntry[]): ProductMediaInput[] {
  return normaliseMedia(entries).map((m) => ({ media_id: m.id, is_primary: m.is_primary }));
}
