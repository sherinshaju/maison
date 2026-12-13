import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MediaItem } from '@/features/media/types';
import type { OfferRow, OfferText, ProductOption } from '../types';
import { sortOffers } from '../utils/order';

export const MEDIA_COLUMNS = 'id, storage_path, source_url, media_type, mime_type, file_size, width, height, alt_en, alt_ar, tags, created_at, poster_media_id';

type MediaRow = Omit<MediaItem, 'usage'> & { poster_media_id: string | null };

type Row = Omit<OfferRow, 'media' | 'branchIds' | 'productIds' | 'en' | 'ar'> & {
  media: MediaRow | null;
  offer_translations: ({ locale: 'en' | 'ar' } & OfferText)[];
  offer_branches: { branch_id: string }[];
  offer_products: { product_id: string }[];
};

export function toMediaItem(m: MediaRow | null): (MediaItem & { poster_media_id: string | null }) | null {
  return m ? { ...m, tags: m.tags ?? [], usage: 0 } : null;
}

function text(rows: Row['offer_translations'], locale: 'en' | 'ar'): OfferText | null {
  const t = rows.find((r) => r.locale === locale);
  return t ? { title: t.title, short_description: t.short_description, description: t.description, terms: t.terms } : null;
}

/** Every offer (staff can read all; RLS decides who may change them). */
export async function listOffers(): Promise<OfferRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('offers')
    .select(`id, offer_type, custom_type_label, start_at, end_at, status, scope, display_priority, updated_at,
      media(${MEDIA_COLUMNS}),
      offer_translations(locale, title, short_description, description, terms),
      offer_branches(branch_id),
      offer_products(product_id)`)
    .order('display_priority', { ascending: false })
    .limit(500);
  if (error) throw error;
  const rows = ((data ?? []) as unknown as Row[]).map((o) => ({
    id: o.id,
    offer_type: o.offer_type,
    custom_type_label: o.custom_type_label,
    media: toMediaItem(o.media),
    start_at: o.start_at,
    end_at: o.end_at,
    status: o.status,
    scope: o.scope,
    display_priority: o.display_priority,
    updated_at: o.updated_at,
    branchIds: o.offer_branches.map((b) => b.branch_id),
    productIds: o.offer_products.map((p) => p.product_id),
    en: text(o.offer_translations, 'en') ?? { title: 'Untitled offer', short_description: null, description: null, terms: null },
    ar: text(o.offer_translations, 'ar'),
  }));
  return sortOffers(rows);
}

type ProductRow = {
  id: string;
  slug: string;
  product_translations: { locale: string; name: string }[];
  categories: { category_translations: { locale: string; name: string }[] } | null;
};

/** Active products for the "linked products" checklist, by English name. */
export async function listProductOptions(): Promise<ProductOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('products')
    .select('id, slug, product_translations(locale, name), categories(category_translations(locale, name))')
    .eq('status', 'active')
    .limit(1000);
  if (error) throw error;
  return ((data ?? []) as unknown as ProductRow[])
    .map((p) => ({
      id: p.id,
      name: p.product_translations.find((t) => t.locale === 'en')?.name ?? p.slug,
      nameAr: p.product_translations.find((t) => t.locale === 'ar')?.name ?? null,
      category: p.categories?.category_translations.find((t) => t.locale === 'en')?.name ?? '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
