export type ProductStatus = 'draft' | 'active' | 'archived';

export type MediaThumbData = {
  storage_path: string | null;
  source_url: string | null;
  media_type: 'image' | 'video';
  alt_en: string | null;
};

export type ProductListItem = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  nameAr: string | null;
  categoryId: string;
  categoryName: string;
  basePrice: string;
  status: ProductStatus;
  isFeatured: boolean;
  branchCount: number;
  image: MediaThumbData | null;
};

/** A photo or video attached to a product, as the form edits it. */
export type ProductMediaEntry = MediaThumbData & { id: string; is_primary: boolean };

export type ProductDetail = {
  id: string;
  slug: string;
  sku: string | null;
  categoryId: string;
  basePrice: string;
  status: ProductStatus;
  isFeatured: boolean;
  tags: string[];
  en: { name: string; short_description: string | null; description: string | null };
  ar: { name: string; short_description: string | null; description: string | null } | null;
  dietaryLabels: string[];
  allergens: string[];
  media: ProductMediaEntry[];
};

/** One row of the per-product branch pricing table (spec §7.3). */
export type BranchPriceRow = {
  branchId: string;
  branchName: string;
  branchStatus: 'active' | 'inactive';
  hasRow: boolean;
  isAssigned: boolean;
  isAvailable: boolean;
  customPrice: string | null;
  updatedAt: string | null;
};

export type Option = { value: string; label: string; muted?: boolean };

export type ProductOptions = {
  categories: Option[];
  dietaryLabels: Option[];
  allergens: Option[];
};
