// Guest-side product search over the menu already on the page (no request, nothing logged).
import type { MenuData, MenuProduct } from '../types';

const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g; // tashkeel + tatweel
const LATIN_MARKS = /[̀-ͯ]/g;

/** Lower-case, accents and Arabic diacritics removed, common Arabic letter variants folded. */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(LATIN_MARKS, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

type Indexed = { product: MenuProduct; name: string; rest: string; order: number };

/** Builds the searchable text once per menu: name, description, category, dietary labels. */
export function buildSearchIndex(data: Pick<MenuData, 'products' | 'categories' | 'labels'>): Indexed[] {
  const categories = new Map(data.categories.map((c, i) => [c.id, { name: c.name, order: i }]));
  return data.products.map((p, i) => {
    const category = categories.get(p.category_id);
    const labels = p.labels.map((key) => data.labels[key]?.name ?? '').join(' ');
    return {
      product: p,
      name: normalizeSearch(p.name),
      rest: normalizeSearch([p.short_description, p.description, category?.name, labels].filter(Boolean).join(' ')),
      order: (category?.order ?? 999) * 10_000 + i,
    };
  });
}

/**
 * Every word of the query must appear somewhere. Ranked: name starts with the query,
 * a name word starts with it, name contains it, then matches elsewhere; sold-out items last,
 * menu order breaks ties.
 */
export function searchProducts(index: Indexed[], query: string): MenuProduct[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const words = q.split(' ');
  const hits: { product: MenuProduct; score: number; order: number }[] = [];
  for (const item of index) {
    const all = `${item.name} ${item.rest}`;
    if (!words.every((w) => all.includes(w))) continue;
    const score = item.name.startsWith(q) ? 0
      : ` ${item.name}`.includes(` ${words[0]}`) ? 1
        : item.name.includes(words[0]) ? 2
          : 3;
    hits.push({ product: item.product, score: score + (item.product.is_available ? 0 : 10), order: item.order });
  }
  return hits.sort((a, b) => a.score - b.score || a.order - b.order).map((h) => h.product);
}
