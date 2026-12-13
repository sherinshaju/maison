// Turns a media record (storage path or external CC0 URL) into a usable URL.
type MediaLike = { path?: string | null; url?: string | null; storage_path?: string | null; source_url?: string | null };

export function mediaUrl(m: MediaLike | null | undefined): string | null {
  if (!m) return null;
  const path = m.path ?? m.storage_path;
  if (path) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return base ? `${base}/storage/v1/object/public/media/${path.split('/').map(encodeURIComponent).join('/')}` : null;
  }
  return m.url ?? m.source_url ?? null;
}

export function mediaAlt(m: { alt_en?: string | null; alt_ar?: string | null } | null | undefined, locale: 'en' | 'ar'): string {
  if (!m) return '';
  return (locale === 'ar' ? m.alt_ar || m.alt_en : m.alt_en || m.alt_ar) ?? '';
}
