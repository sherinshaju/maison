import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { AdminUser } from '@/lib/auth/session';
import { buildReport, type AnalyticsRaw, type AnalyticsReport, type Names } from '../report';
import type { DateRange } from '../range';

type Tr = Record<string, string> & { locale: string };

async function names(table: string, idColumn: string, nameColumn: string, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase.from(table).select(`${idColumn}, locale, ${nameColumn}`).in(idColumn, ids);
  const map = new Map<string, string>();
  // English first, Arabic only as a fallback.
  for (const row of ((data ?? []) as unknown as Tr[]).sort((a, b) => (a.locale === 'en' ? 1 : 0) - (b.locale === 'en' ? 1 : 0))) {
    map.set(row[idColumn], row[nameColumn]);
  }
  return map;
}

/** The user's branch to filter by: only one they may see, else null (= all allowed branches). */
export function pickAnalyticsBranch(user: AdminUser, requested: string | null | undefined): string | null {
  return requested && user.branches.some((b) => b.id === requested) ? requested : null;
}

/**
 * Calls admin_analytics() with the user's session (the function re-checks the permission and limits
 * branch users to their branches), then resolves ids to English names (RLS-scoped reads).
 */
export async function getAnalytics(user: AdminUser, range: DateRange, branchId: string | null): Promise<AnalyticsReport> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_analytics', { p_from: range.fromIso, p_to: range.toIso, p_branch: branchId });
  if (error) throw error;
  const raw = (data ?? null) as AnalyticsRaw | null;

  const promos = raw?.promotions ?? [];
  const [products, categories, offers, banners] = await Promise.all([
    names('product_translations', 'product_id', 'name', (raw?.top_products ?? []).map((p) => p.product_id)),
    names('category_translations', 'category_id', 'name', (raw?.top_categories ?? []).map((c) => c.category_id)),
    names('offer_translations', 'offer_id', 'title', promos.filter((p) => p.kind === 'offer').map((p) => p.id)),
    names('banner_translations', 'banner_id', 'title', promos.filter((p) => p.kind === 'banner').map((p) => p.id)),
  ]);
  const lookup: Names = { branches: new Map(user.branches.map((b) => [b.id, b.name])), products, categories, offers, banners };
  return buildReport(raw, lookup, range);
}
