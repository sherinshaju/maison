import 'server-only';
import { refresh, updateTag } from 'next/cache';
import { menuTags } from '@/features/public-menu/cache';

/**
 * Call from server actions after a successful write (maison-menu-engine §7).
 * updateTag expires the cached menus immediately, so sold-out and price changes show on
 * the next guest request, and re-renders the admin page that made the change.
 */
export function revalidateMenus(target: { branchIds?: string[]; all?: boolean }): void {
  if (target.all || !target.branchIds?.length) {
    updateTag(menuTags.all);
    return;
  }
  for (const id of new Set(target.branchIds)) updateTag(menuTags.branch(id));
}

/** Re-render the current admin page for changes that don't affect public menus. */
export function refreshAdmin(): void {
  refresh();
}
