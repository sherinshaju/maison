import type { MediaItem } from '@/features/media/types';
import type { PublishStatus, Scope } from '@/features/offers';

export type BannerText = { title: string; headline: string | null; subline: string | null; cta_label: string | null };

export type BannerMedia = MediaItem & { poster_media_id?: string | null };

export type BannerRow = {
  id: string;
  media: BannerMedia | null;
  click_url: string | null;
  start_at: string;
  end_at: string | null;
  status: PublishStatus;
  scope: Scope;
  display_order: number;
  branchIds: string[];
  en: BannerText;
  ar: BannerText | null;
  updated_at: string;
};
