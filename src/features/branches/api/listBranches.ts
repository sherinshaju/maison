import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MediaItem } from '@/features/media/types';
import type { BranchRecord } from '../types';

type Tr = { locale: string; name: string; address: string | null; opening_hours: string | null };
type MediaRow = Pick<MediaItem, 'id' | 'storage_path' | 'source_url' | 'media_type' | 'mime_type' | 'width' | 'height' | 'alt_en' | 'alt_ar' | 'created_at'>;
type QrRow = { version: number; generated_at: string };
type Row = {
  id: string; slug: string; code: string; status: BranchRecord['status']; phone: string | null; email: string | null;
  google_maps_url: string | null; google_review_url: string | null; updated_at: string;
  branch_translations: Tr[];
  media: MediaRow | MediaRow[] | null;
  qr_codes: QrRow | QrRow[] | null;
};

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

/** Branches the user can see (RLS: all for global roles, assigned ones for branch roles). */
export async function listBranches(): Promise<BranchRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('branches')
    .select(`id, slug, code, status, phone, email, google_maps_url, google_review_url, updated_at,
      branch_translations(locale, name, address, opening_hours),
      media(id, storage_path, source_url, media_type, mime_type, width, height, alt_en, alt_ar, created_at),
      qr_codes(version, generated_at)`)
    .order('display_order')
    .order('slug');
  if (error) throw error;

  return ((data ?? []) as unknown as Row[]).map((b) => {
    const en = b.branch_translations.find((t) => t.locale === 'en');
    const ar = b.branch_translations.find((t) => t.locale === 'ar');
    const m = one(b.media);
    const qr = one(b.qr_codes);
    return {
      id: b.id,
      slug: b.slug,
      code: b.code,
      status: b.status,
      phone: b.phone,
      email: b.email,
      googleMapsUrl: b.google_maps_url,
      googleReviewUrl: b.google_review_url,
      image: m ? { ...m, file_size: null, tags: [], usage: 1 } : null,
      nameEn: en?.name ?? b.slug,
      nameAr: ar?.name ?? null,
      addressEn: en?.address ?? null,
      addressAr: ar?.address ?? null,
      hoursEn: en?.opening_hours ?? null,
      hoursAr: ar?.opening_hours ?? null,
      qrVersion: qr?.version ?? 1,
      qrGeneratedAt: qr?.generated_at ?? null,
      updatedAt: b.updated_at,
    };
  });
}
