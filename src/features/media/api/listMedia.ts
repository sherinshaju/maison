import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MediaItem } from '../types';

type Filters = { type?: 'image' | 'video'; query?: string; limit?: number };

/** Media with how many places use it (products, categories, offers, banners, branches). */
export async function listMedia({ type, query, limit = 120 }: Filters = {}): Promise<MediaItem[]> {
  const supabase = await createClient();
  let q = supabase
    .from('media')
    .select('id, storage_path, source_url, media_type, mime_type, file_size, width, height, alt_en, alt_ar, tags, created_at, product_media(count), categories(count), offers(count), banners(count), branches(count)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (type) q = q.eq('media_type', type);
  if (query?.trim()) {
    const term = query.trim().replace(/[%,()]/g, ' ');
    q = q.or(`alt_en.ilike.%${term}%,alt_ar.ilike.%${term}%,storage_path.ilike.%${term}%,tags.cs.{${term.toLowerCase()}}`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((m) => {
    const count = (k: string) => ((m as Record<string, unknown>)[k] as { count: number }[] | undefined)?.[0]?.count ?? 0;
    return {
      id: m.id, storage_path: m.storage_path, source_url: m.source_url, media_type: m.media_type, mime_type: m.mime_type,
      file_size: m.file_size, width: m.width, height: m.height, alt_en: m.alt_en, alt_ar: m.alt_ar, tags: m.tags ?? [],
      created_at: m.created_at,
      usage: count('product_media') + count('categories') + count('offers') + count('banners') + count('branches'),
    } as MediaItem;
  });
}
