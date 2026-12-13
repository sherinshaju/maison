import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { sortBanners } from '@/features/offers';
import type { BannerMedia, BannerRow, BannerText } from '../types';

const MEDIA_COLUMNS = 'id, storage_path, source_url, media_type, mime_type, file_size, width, height, alt_en, alt_ar, tags, created_at, poster_media_id';

type Row = Omit<BannerRow, 'media' | 'branchIds' | 'en' | 'ar'> & {
  media: Omit<BannerMedia, 'usage'> | null;
  banner_translations: ({ locale: 'en' | 'ar' } & BannerText)[];
  banner_branches: { branch_id: string }[];
};

function text(rows: Row['banner_translations'], locale: 'en' | 'ar'): BannerText | null {
  const t = rows.find((r) => r.locale === locale);
  return t ? { title: t.title, headline: t.headline, subline: t.subline, cta_label: t.cta_label } : null;
}

/** Every banner in display order (staff can read all; RLS decides who may change them). */
export async function listBanners(): Promise<BannerRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('banners')
    .select(`id, click_url, start_at, end_at, status, scope, display_order, updated_at,
      media(${MEDIA_COLUMNS}),
      banner_translations(locale, title, headline, subline, cta_label),
      banner_branches(branch_id)`)
    .order('display_order')
    .limit(500);
  if (error) throw error;
  return sortBanners(((data ?? []) as unknown as Row[]).map((b) => ({
    id: b.id,
    media: b.media ? { ...b.media, tags: b.media.tags ?? [], usage: 0 } : null,
    click_url: b.click_url,
    start_at: b.start_at,
    end_at: b.end_at,
    status: b.status,
    scope: b.scope,
    display_order: b.display_order,
    updated_at: b.updated_at,
    branchIds: b.banner_branches.map((x) => x.branch_id),
    en: text(b.banner_translations, 'en') ?? { title: 'Untitled banner', headline: null, subline: null, cta_label: null },
    ar: text(b.banner_translations, 'ar'),
  })));
}
