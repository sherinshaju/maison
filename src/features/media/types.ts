export type MediaItem = {
  id: string;
  storage_path: string | null;
  source_url: string | null;
  media_type: 'image' | 'video';
  mime_type: string;
  file_size: number | null;
  width: number | null;
  height: number | null;
  alt_en: string | null;
  alt_ar: string | null;
  tags: string[];
  created_at: string;
  usage: number;
};

export const UPLOAD_LIMITS = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 8 * 1024 * 1024 },
  video: { types: ['video/mp4'], maxBytes: 30 * 1024 * 1024 },
} as const;
