import type { MediaItem } from '@/features/media/types';
import type { OfferType } from './schemas';
import type { PublishStatus, Scope } from './utils/promo';

export type OfferText = { title: string; short_description: string | null; description: string | null; terms: string | null };

export type OfferRow = {
  id: string;
  offer_type: OfferType;
  custom_type_label: string | null;
  media: MediaItem | null;
  start_at: string;
  end_at: string | null;
  status: PublishStatus;
  scope: Scope;
  display_priority: number;
  branchIds: string[];
  productIds: string[];
  en: OfferText;
  ar: OfferText | null;
  updated_at: string;
};

export type ProductOption = { id: string; name: string; nameAr: string | null; category: string };

/** What the screen may do for the signed-in user (re-checked on the server). */
export type PromoAccess = { canGlobal: boolean; canBranch: boolean; userBranchIds: string[] };
