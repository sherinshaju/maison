import type { MediaItem } from '@/features/media/types';

export type BranchStatus = 'active' | 'inactive';

/** One branch as the admin screens see it (branches, reviews, QR). */
export type BranchRecord = {
  id: string;
  slug: string;
  code: string;
  status: BranchStatus;
  phone: string | null;
  email: string | null;
  googleMapsUrl: string | null;
  googleReviewUrl: string | null;
  image: MediaItem | null;
  nameEn: string;
  nameAr: string | null;
  addressEn: string | null;
  addressAr: string | null;
  hoursEn: string | null;
  hoursAr: string | null;
  qrVersion: number;
  qrGeneratedAt: string | null;
  updatedAt: string;
};
