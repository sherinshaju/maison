import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { AdminBranch } from '@/lib/auth/session';
import type { BranchPriceRow, MediaThumbData, ProductDetail, ProductStatus } from '../types';

type Tr = { locale: string; name: string; short_description: string | null; description: string | null };
type Row = {
  id: string; slug: string; sku: string | null; status: ProductStatus; base_price: number | string; is_featured: boolean;
  category_id: string; tags: string[] | null;
  product_translations: Tr[];
  product_dietary_labels: { label_key: string }[];
  product_allergens: { allergen_key: string }[];
  product_media: { media_id: string; is_primary: boolean; display_order: number; media: MediaThumbData | null }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One product with everything the edit form needs, or null if it doesn't exist. */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('products')
    .select(`id, slug, sku, status, base_price, is_featured, category_id, tags,
      product_translations(locale, name, short_description, description),
      product_dietary_labels(label_key),
      product_allergens(allergen_key),
      product_media(media_id, is_primary, display_order, media(storage_path, source_url, media_type, alt_en))`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const p = data as unknown as Row;
  const tr = (locale: string) => p.product_translations.find((t) => t.locale === locale);
  const en = tr('en');
  const ar = tr('ar');
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    categoryId: p.category_id,
    basePrice: String(p.base_price),
    status: p.status,
    isFeatured: p.is_featured,
    tags: p.tags ?? [],
    en: { name: en?.name ?? '', short_description: en?.short_description ?? null, description: en?.description ?? null },
    ar: ar ? { name: ar.name, short_description: ar.short_description, description: ar.description } : null,
    dietaryLabels: p.product_dietary_labels.map((l) => l.label_key),
    allergens: p.product_allergens.map((a) => a.allergen_key),
    media: [...p.product_media]
      .sort((a, b) => a.display_order - b.display_order)
      .filter((m) => m.media)
      .map((m) => ({ id: m.media_id, is_primary: m.is_primary, ...(m.media as MediaThumbData) })),
  };
}

/** The product's override row at every branch the user can see (RLS), merged with the branch list. */
export async function getProductBranchRows(productId: string, branches: AdminBranch[]): Promise<BranchPriceRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('branch_products')
    .select('branch_id, is_assigned, is_available, custom_price, updated_at')
    .eq('product_id', productId);
  if (error) throw error;
  const byBranch = new Map((data ?? []).map((r) => [r.branch_id as string, r]));
  return branches.map((b) => {
    const r = byBranch.get(b.id);
    return {
      branchId: b.id,
      branchName: b.name,
      branchStatus: b.status,
      hasRow: Boolean(r),
      isAssigned: Boolean(r?.is_assigned),
      isAvailable: r ? Boolean(r.is_available) : true,
      customPrice: r?.custom_price === null || r?.custom_price === undefined ? null : String(r.custom_price),
      updatedAt: (r?.updated_at as string | undefined) ?? null,
    };
  });
}
