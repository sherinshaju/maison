import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { AdminUser } from '@/lib/auth/session';

export type DashboardData = {
  counts: { branches: number; activeBranches: number; products: number; categories: number; assigned: number; offers: number; banners: number; scans: number | null };
  recent: { created_at: string; actor_email: string | null; action: string; entity_type: string; entity_id: string; new_values: Record<string, unknown> | null }[];
  latest: { id: string; slug: string; name: string; price: string; status: string; image: { path: string | null; url: string | null } | null }[];
};

const live = (rows: { status: string; start_at: string; end_at: string | null }[]) => {
  const now = Date.now();
  return rows.filter((r) => r.status === 'active' && new Date(r.start_at).getTime() <= now && (!r.end_at || new Date(r.end_at).getTime() > now)).length;
};

/** Everything the dashboard shows, read through RLS (each role sees its own scope). */
export async function getDashboard(user: AdminUser): Promise<DashboardData> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const canScans = user.permissions.has('analytics.view_all') || user.permissions.has('analytics.view_branch');

  const [products, categories, assigned, offers, banners, recent, latest, analytics] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }).neq('status', 'archived'),
    supabase.from('categories').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('branch_products').select('product_id', { count: 'exact', head: true }).eq('is_assigned', true),
    supabase.from('offers').select('status, start_at, end_at'),
    supabase.from('banners').select('status, start_at, end_at'),
    supabase.rpc('admin_recent_changes', { p_limit: 8 }),
    supabase.from('products')
      .select('id, slug, base_price, status, updated_at, product_translations(locale, name), product_media(is_primary, media(storage_path, source_url))')
      .order('updated_at', { ascending: false }).limit(6),
    canScans ? supabase.rpc('admin_analytics', { p_from: since, p_to: new Date().toISOString(), p_branch: null }) : Promise.resolve({ data: null }),
  ]);

  return {
    counts: {
      branches: user.branches.length,
      activeBranches: user.branches.filter((b) => b.status === 'active').length,
      products: products.count ?? 0,
      categories: categories.count ?? 0,
      assigned: assigned.count ?? 0,
      offers: live((offers.data ?? []) as never[]),
      banners: live((banners.data ?? []) as never[]),
      scans: canScans ? Number((analytics.data as { scans?: number } | null)?.scans ?? 0) : null,
    },
    recent: (recent.data ?? []) as DashboardData['recent'],
    latest: (latest.data ?? []).map((p) => {
      const tr = (p.product_translations as { locale: string; name: string }[]) ?? [];
      const media = ((p.product_media as unknown as { is_primary: boolean; media: { storage_path: string | null; source_url: string | null } }[]) ?? [])
        .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.media;
      return {
        id: p.id as string, slug: p.slug as string, status: p.status as string, price: String(p.base_price),
        name: tr.find((t) => t.locale === 'en')?.name ?? (p.slug as string),
        image: media ? { path: media.storage_path, url: media.source_url } : null,
      };
    }),
  };
}
