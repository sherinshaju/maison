import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import type { Locale } from '@/i18n/config';
import type { MenuData } from '../types';
import { menuTags } from '../cache';

const MAX_TTL = 300; // seconds (architecture plan §8)

function secondsUntil(iso: string | null): number {
  if (!iso) return MAX_TTL;
  const s = Math.ceil((new Date(iso).getTime() - Date.now()) / 1000);
  return Math.max(15, Math.min(MAX_TTL, s));
}

async function loadFixture(slug: string, locale: Locale): Promise<MenuData | null> {
  // Development-only stand-in while the database isn't reachable (MENU_FIXTURES=1).
  const data = (await import('../../../../test/fixtures/menu-fixture.json')).default as unknown as Record<Locale, MenuData>;
  const menu = structuredClone(data[locale]);
  menu.branch.slug = slug;
  return menu;
}

/**
 * The whole menu for one branch + locale, cached and tagged so admin saves can
 * refresh it (maison-menu-engine §6–7). Returns null for unknown/inactive branches.
 */
export async function getBranchMenu(slug: string, locale: Locale): Promise<MenuData | null> {
  'use cache';
  cacheTag(menuTags.all, menuTags.slug(slug));

  if (process.env.MENU_FIXTURES === '1' && process.env.NODE_ENV !== 'production') {
    cacheLife('seconds');
    return loadFixture(slug, locale);
  }

  const { data, error } = await createPublicClient().rpc('public_branch_menu', { p_slug: slug, p_locale: locale });
  if (error) {
    cacheLife('seconds');
    throw new Error(`public_branch_menu failed: ${error.code ?? ''} ${error.message}`);
  }
  const menu = data as MenuData | null;
  if (menu) cacheTag(menuTags.branch(menu.branch.id));
  cacheLife({ stale: 30, revalidate: secondsUntil(menu?.next_change ?? null), expire: 3600 });
  return menu;
}

/** Current slug for a renamed branch, so old printed QR codes redirect (plan §5). */
export async function getCurrentSlug(oldSlug: string): Promise<string | null> {
  'use cache';
  cacheTag(menuTags.all);
  cacheLife('minutes');
  if (process.env.MENU_FIXTURES === '1' && process.env.NODE_ENV !== 'production') return null;
  const { data } = await createPublicClient().rpc('branch_current_slug', { p_slug: oldSlug });
  return (data as string | null) ?? null;
}
