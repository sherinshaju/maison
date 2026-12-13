import { sortBanners } from '@/features/offers';

type Orderable = { id: string; start_at: string; display_order: number };
export type OrderUpdate = { id: string; display_order: number };

/**
 * Up/down for banners (plan D13: display_order asc, ties by start_at desc then id). Returns only the
 * rows whose display_order must change. Swaps the two values when that is unambiguous; otherwise
 * renumbers the list 10, 20, 30… so ties can't hide the move.
 */
export function planMove(items: readonly Orderable[], id: string, direction: 'up' | 'down'): OrderUpdate[] {
  const list = sortBanners(items);
  const i = list.findIndex((b) => b.id === id);
  const j = direction === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return [];
  const a = list[i];
  const b = list[j];
  const sharing = list.filter((x) => x.display_order === a.display_order || x.display_order === b.display_order).length;
  if (a.display_order !== b.display_order && sharing === 2) {
    return [{ id: a.id, display_order: b.display_order }, { id: b.id, display_order: a.display_order }];
  }
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  const before = new Map(list.map((x) => [x.id, x.display_order]));
  return next
    .map((x, k) => ({ id: x.id, display_order: (k + 1) * 10 }))
    .filter((u) => before.get(u.id) !== u.display_order);
}

/** Order for a new banner: after every existing one. */
export function nextDisplayOrder(items: readonly { display_order: number }[]): number {
  return items.length ? Math.max(...items.map((b) => b.display_order)) + 10 : 10;
}
