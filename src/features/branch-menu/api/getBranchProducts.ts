import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type BranchProductRow = {
  productId: string;
  slug: string;
  name: string;
  nameAr: string | null;
  categoryId: string;
  categoryName: string;
  categoryOrder: number;
  status: 'draft' | 'active' | 'archived';
  basePrice: string;
  customPrice: string | null;
  isAssigned: boolean;
  isAvailable: boolean;
  assignedRow: boolean;
  updatedAt: string | null;
  image: { path: string | null; url: string | null } | null;
};

type Row = {
  id: string; slug: string; status: BranchProductRow['status']; base_price: number | string; display_order: number; category_id: string;
  product_translations: { locale: string; name: string }[];
  categories: { display_order: number; category_translations: { locale: string; name: string }[] } | null;
  product_media: { is_primary: boolean; media: { storage_path: string | null; source_url: string | null } | null }[];
  branch_products: { is_assigned: boolean; is_available: boolean; custom_price: number | string | null; updated_at: string }[];
};

/** Every non-archived product with this branch's override row (RLS limits branch users to their branches). */
export async function getBranchProducts(branchId: string): Promise<BranchProductRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('products')
    .select(`id, slug, status, base_price, display_order, category_id,
      product_translations(locale, name),
      categories(display_order, category_translations(locale, name)),
      product_media(is_primary, media(storage_path, source_url)),
      branch_products(is_assigned, is_available, custom_price, updated_at)`)
    .neq('status', 'archived')
    .eq('branch_products.branch_id', branchId)
    .order('display_order');
  if (error) throw error;

  return ((data ?? []) as unknown as Row[])
    .map((p) => {
      const bp = p.branch_products[0];
      const cat = p.categories;
      const media = [...p.product_media].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.media ?? null;
      return {
        productId: p.id,
        slug: p.slug,
        name: p.product_translations.find((t) => t.locale === 'en')?.name ?? p.slug,
        nameAr: p.product_translations.find((t) => t.locale === 'ar')?.name ?? null,
        categoryId: p.category_id,
        categoryName: cat?.category_translations.find((t) => t.locale === 'en')?.name ?? '—',
        categoryOrder: cat?.display_order ?? 0,
        status: p.status,
        basePrice: String(p.base_price),
        customPrice: bp?.custom_price === null || bp?.custom_price === undefined ? null : String(bp.custom_price),
        isAssigned: Boolean(bp?.is_assigned),
        isAvailable: bp ? bp.is_available : true,
        assignedRow: Boolean(bp),
        updatedAt: bp?.updated_at ?? null,
        image: media ? { path: media.storage_path, url: media.source_url } : null,
      };
    })
    .sort((a, b) => a.categoryOrder - b.categoryOrder || a.name.localeCompare(b.name));
}

/** The branch to show: ?branch= if the user may see it, else their first branch. */
export function pickBranch<T extends { id: string }>(branches: T[], requested: string | undefined): T | undefined {
  return branches.find((b) => b.id === requested) ?? branches[0];
}
