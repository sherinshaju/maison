// Ordering (plan D13): offers by display_priority desc, banners by display_order asc;
// ties by start_at desc, then id.

type Base = { id: string; start_at: string };

function tie(a: Base, b: Base): number {
  const t = new Date(b.start_at).getTime() - new Date(a.start_at).getTime();
  return t !== 0 ? t : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function sortOffers<T extends Base & { display_priority: number }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => b.display_priority - a.display_priority || tie(a, b));
}

export function sortBanners<T extends Base & { display_order: number }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => a.display_order - b.display_order || tie(a, b));
}
