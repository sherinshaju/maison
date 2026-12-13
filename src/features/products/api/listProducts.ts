import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MediaThumbData, ProductListItem, ProductOptions, ProductStatus } from '../types';

type Tr = { locale: string; name: string };
type Row = {
  id: string; slug: string; sku: string | null; status: ProductStatus; base_price: number | string; is_featured: boolean; category_id: string;
  product_translations: Tr[];
  categories: { category_translations: Tr[] } | null;
  product_media: { is_primary: boolean; display_order: number; media: MediaThumbData | null }[];
  branch_products: { is_assigned: boolean }[];
};

const nameOf = (list: Tr[] | undefined, locale: 'en' | 'ar') => list?.find((t) => t.locale === locale)?.name ?? null;

/** Every product in the catalogue (archived included; the screen hides them by default). */
export async function listProducts(): Promise<ProductListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('products')
    .select(`id, slug, sku, status, base_price, is_featured, category_id,
      product_translations(locale, name),
      categories(category_translations(locale, name)),
      product_media(is_primary, display_order, media(storage_path, source_url, media_type, alt_en)),
      branch_products(is_assigned)`)
    .order('display_order')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return ((data ?? []) as unknown as Row[])
    .map((p) => {
      const media = [...p.product_media].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order)[0]?.media ?? null;
      return {
        id: p.id,
        slug: p.slug,
        sku: p.sku,
        name: nameOf(p.product_translations, 'en') ?? p.slug,
        nameAr: nameOf(p.product_translations, 'ar'),
        categoryId: p.category_id,
        categoryName: nameOf(p.categories?.category_translations, 'en') ?? '—',
        basePrice: String(p.base_price),
        status: p.status,
        isFeatured: p.is_featured,
        branchCount: p.branch_products.filter((b) => b.is_assigned).length,
        image: media,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Choices for the product form and filters: categories, dietary labels, allergens. */
export async function getProductOptions(): Promise<ProductOptions> {
  const supabase = await createClient();
  const [cats, labels, allergens] = await Promise.all([
    supabase.from('categories').select('id, status, display_order, category_translations(locale, name)').order('display_order'),
    supabase.from('dietary_labels').select('key, name_en').order('display_order'),
    supabase.from('allergens').select('key, name_en').order('display_order'),
  ]);
  if (cats.error) throw cats.error;
  if (labels.error) throw labels.error;
  if (allergens.error) throw allergens.error;
  return {
    categories: ((cats.data ?? []) as unknown as { id: string; status: string; category_translations: Tr[] }[]).map((c) => ({
      value: c.id,
      label: (nameOf(c.category_translations, 'en') ?? 'Untitled') + (c.status === 'active' ? '' : ' (hidden)'),
      muted: c.status !== 'active',
    })),
    dietaryLabels: (labels.data ?? []).map((l) => ({ value: l.key as string, label: l.name_en as string })),
    allergens: (allergens.data ?? []).map((a) => ({ value: a.key as string, label: a.name_en as string })),
  };
}
