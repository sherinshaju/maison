// Shape returned by public.public_branch_menu (supabase/migrations/…006_functions.sql).
import type { Locale } from '@/i18n/config';

export type MenuMedia = {
  id: string;
  type: 'image' | 'video';
  path: string | null;
  url: string | null;
  width: number | null;
  height: number | null;
  alt_en: string | null;
  alt_ar: string | null;
  poster: { path: string | null; url: string | null } | null;
};

export type MenuBranch = {
  id: string;
  slug: string;
  code: string;
  name: string;
  address: string | null;
  opening_hours: string | null;
  phone: string | null;
  email: string | null;
  maps_url: string | null;
  review_url: string | null;
};

export type MenuBanner = {
  id: string;
  click_url: string | null;
  title: string;
  headline: string | null;
  subline: string | null;
  cta_label: string | null;
  media: MenuMedia;
};

export type OfferType =
  | 'percentage' | 'fixed_amount' | 'bogo' | 'combo' | 'special_menu' | 'festive' | 'announcement' | 'custom';

export type MenuOffer = {
  id: string;
  type: OfferType;
  custom_type_label: string | null;
  end_at: string | null;
  title: string;
  short_description: string | null;
  description: string | null;
  terms: string | null;
  media: MenuMedia | null;
  product_ids: string[];
};

export type MenuCategory = {
  id: string;
  icon: string | null;
  name: string;
  description: string | null;
  media: MenuMedia | null;
};

export type MenuProduct = {
  id: string;
  slug: string;
  category_id: string;
  name: string;
  short_description: string | null;
  description: string | null;
  price: number | string;
  is_available: boolean;
  is_featured: boolean;
  labels: string[];
  allergens: string[];
  media: MenuMedia[];
};

export type MenuData = {
  locale: Locale;
  branch: MenuBranch;
  settings: { show_price_decimals: boolean; show_sold_out: boolean };
  banners: MenuBanner[];
  offers: MenuOffer[];
  categories: MenuCategory[];
  products: MenuProduct[];
  labels: Record<string, { name: string; icon: string }>;
  allergens: Record<string, string>;
  next_change: string | null;
};
