import { emptyToNull } from '@/lib/validation';
import type { CategoryFormValues } from './schemas';
import type { CategoryItem } from './types';

type Node = { id: string; parentId: string | null };

/** Every category below `id` (children, grandchildren…). Safe with broken cycles. */
export function descendantIds(list: Node[], id: string): Set<string> {
  const out = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const current = queue.shift() as string;
    for (const c of list) {
      if (c.parentId === current && !out.has(c.id) && c.id !== id) {
        out.add(c.id);
        queue.push(c.id);
      }
    }
  }
  return out;
}

/** Categories that may be the parent of `id`: not itself and not one of its own sub-categories. */
export function parentOptions<T extends Node>(list: T[], id: string | null): T[] {
  if (!id) return list;
  const below = descendantIds(list, id);
  return list.filter((c) => c.id !== id && !below.has(c.id));
}

/** True when making `parentId` the parent of `id` would create a loop. */
export function createsCycle(list: Node[], id: string, parentId: string | null): boolean {
  if (!parentId) return false;
  return parentId === id || descendantIds(list, id).has(parentId);
}

export function toCategoryFormValues(c: CategoryItem | null): CategoryFormValues {
  return {
    name_en: c?.name ?? '',
    name_ar: c?.nameAr ?? '',
    description_en: c?.descriptionEn ?? '',
    description_ar: c?.descriptionAr ?? '',
    icon: c?.icon ?? '',
    image_media_id: c?.image?.id ?? null,
    parent_id: c?.parentId ?? null,
    status: c?.status === 'active' || !c ? 'active' : 'archived',
  };
}

export type CategoryPayload = {
  category: { icon: string | null; image_media_id: string | null; parent_id: string | null; status: 'active' | 'archived' };
  translations: { locale: 'en' | 'ar'; name: string; description: string | null }[];
  removeArabic: boolean;
};

export function buildCategoryPayload(v: CategoryFormValues): CategoryPayload {
  const arName = emptyToNull(v.name_ar);
  const translations: CategoryPayload['translations'] = [{ locale: 'en', name: v.name_en.trim(), description: emptyToNull(v.description_en) }];
  if (arName) translations.push({ locale: 'ar', name: arName, description: emptyToNull(v.description_ar) });
  return {
    category: { icon: v.icon || null, image_media_id: v.image_media_id || null, parent_id: v.parent_id || null, status: v.status },
    translations,
    removeArabic: !arName,
  };
}

export function filterCategories(list: CategoryItem[], query: string): CategoryItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) => c.name.toLowerCase().includes(q) || (c.nameAr ?? '').includes(query.trim()));
}

/** Moves the item with `activeId` to where `overId` is (drag and drop). */
export function reorderIds(ids: string[], activeId: string, overId: string): string[] {
  const from = ids.indexOf(activeId);
  const to = ids.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = [...ids];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
