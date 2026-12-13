import type { MediaItem } from '@/features/media/types';

export type CategoryStatus = 'draft' | 'active' | 'archived';

export type CategoryItem = {
  id: string;
  name: string;
  nameAr: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  icon: string | null;
  parentId: string | null;
  status: CategoryStatus;
  displayOrder: number;
  productCount: number;
  image: MediaItem | null;
};
