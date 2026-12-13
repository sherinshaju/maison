import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MediaItem } from '@/features/media/types';
import type { CategoryItem, CategoryStatus } from '../types';

type Tr = { locale: string; name: string; description: string | null };
type Row = {
  id: string; icon: string | null; parent_id: string | null; status: CategoryStatus; display_order: number;
  category_translations: Tr[];
  media: Omit<MediaItem, 'usage'> | null;
  products: { count: number }[];
};

/** All categories in menu order, with names, image and how many products use each. */
export async function listCategories(): Promise<CategoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select(`id, icon, parent_id, status, display_order,
      category_translations(locale, name, description),
      media(id, storage_path, source_url, media_type, mime_type, file_size, width, height, alt_en, alt_ar, tags, created_at),
      products(count)`)
    .order('display_order')
    .order('created_at');
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map((c) => {
    const en = c.category_translations.find((t) => t.locale === 'en');
    const ar = c.category_translations.find((t) => t.locale === 'ar');
    return {
      id: c.id,
      name: en?.name ?? 'Untitled',
      nameAr: ar?.name ?? null,
      descriptionEn: en?.description ?? null,
      descriptionAr: ar?.description ?? null,
      icon: c.icon,
      parentId: c.parent_id,
      status: c.status,
      displayOrder: c.display_order,
      productCount: c.products?.[0]?.count ?? 0,
      image: c.media ? { ...c.media, tags: c.media.tags ?? [], usage: 0 } : null,
    };
  });
}
