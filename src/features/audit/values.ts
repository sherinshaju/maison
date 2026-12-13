// Field labels and value formatting for audit rows (spec §15). Pure.
import { formatDateTime } from '@/lib/format/date';
import { formatAED } from '@/lib/format/money';

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type Values = Record<string, Json>;

export type AuditLookups = {
  products: Map<string, string>;
  categories: Map<string, string>;
  branches: Map<string, string>;
  offers: Map<string, string>;
  banners: Map<string, string>;
  users: Map<string, string>;
  roles: Map<string, string>;
  permissions: Map<string, string>;
};

export const emptyLookups = (): AuditLookups => ({
  products: new Map(), categories: new Map(), branches: new Map(), offers: new Map(), banners: new Map(),
  users: new Map(), roles: new Map(), permissions: new Map(),
});

/** Audited tables (private.audit triggers) with plain names for the filter. */
export const ENTITY_LABELS: Record<string, string> = {
  products: 'Products',
  product_translations: 'Product text',
  product_media: 'Product photos',
  categories: 'Categories',
  category_translations: 'Category text',
  branch_products: 'Branch prices, menus and sold out',
  branches: 'Branches',
  branch_translations: 'Branch details',
  offers: 'Offers',
  offer_translations: 'Offer text',
  offer_branches: 'Offer branches',
  banners: 'Banners',
  banner_branches: 'Banner branches',
  media: 'Media library',
  profiles: 'Users',
  user_roles: 'User roles',
  user_branches: 'User branches',
  role_permissions: 'Role permissions',
  settings: 'Menu settings',
};

const FIELD_LABELS: Record<string, string> = {
  custom_price: 'Branch price', base_price: 'Default price', is_available: 'Availability', is_assigned: 'On the menu',
  is_featured: 'Featured', status: 'Status', name: 'Name', title: 'Title', description: 'Description',
  short_description: 'Short description', display_order: 'Order', display_priority: 'Priority', start_at: 'Starts', end_at: 'Ends',
  show_sold_out: 'Show sold-out items', show_empty_categories: 'Show empty categories', show_price_decimals: 'Always show decimals',
  role_id: 'Role', full_name: 'Name', email: 'Email', google_review_url: 'Google review link', google_maps_url: 'Google Maps link',
  phone: 'Phone', slug: 'Web address', code: 'Branch code', category_id: 'Category', media_id: 'Image', image_media_id: 'Image',
  is_primary: 'Main photo', alt_en: 'Description (English)', alt_ar: 'Description (Arabic)', tags: 'Tags', scope: 'Shown at',
  offer_type: 'Offer type', click_url: 'Link', headline: 'Headline', subline: 'Subline', cta_label: 'Button text', terms: 'Terms',
  address: 'Address', opening_hours: 'Opening hours', locale: 'Language', permission_key: 'Permission', branch_id: 'Branch',
  product_id: 'Product', icon: 'Icon',
};

/** Bookkeeping and identity columns that never need showing in the details. */
const HIDDEN = new Set(['id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'uploaded_by', 'user_id', 'offer_id', 'banner_id']);

export function fieldLabel(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const text = key.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function shortId(id: string | null | undefined): string {
  return id ? id.slice(0, 8) : '';
}

export function money(value: Json | undefined, nullText = 'default price'): string {
  if (value === null || value === undefined || value === '') return nullText;
  try {
    return formatAED(value as number | string, { decimals: 'auto' });
  } catch {
    return String(value);
  }
}

export function capitalise(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, ' ') : text;
}

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** One value in plain English. */
export function formatValue(key: string, value: Json | undefined, lk: AuditLookups): string {
  if (value === null || value === undefined || value === '') {
    if (key === 'custom_price') return 'Default price';
    if (key === 'end_at') return 'No end date';
    return '—';
  }
  switch (key) {
    case 'custom_price':
    case 'base_price': return money(value);
    case 'is_available': return value ? 'Available' : 'Sold out';
    case 'is_assigned': return value ? 'On the menu' : 'Not on the menu';
    case 'status':
    case 'scope':
    case 'offer_type': return capitalise(String(value));
    case 'role_id': return lk.roles.get(String(value)) ?? shortId(String(value));
    case 'branch_id': return lk.branches.get(String(value)) ?? shortId(String(value));
    case 'category_id': return lk.categories.get(String(value)) ?? shortId(String(value));
    case 'product_id': return lk.products.get(String(value)) ?? shortId(String(value));
    case 'permission_key': return lk.permissions.get(String(value)) ?? String(value);
    case 'locale': return value === 'ar' ? 'Arabic' : 'English';
    default: break;
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.length ? value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ') : 'None';
  if (typeof value === 'object') return JSON.stringify(value);
  if (ISO_TIME.test(value)) return formatDateTime(value);
  return value.length > 160 ? `${value.slice(0, 157)}…` : value;
}

export type Change = { field: string; label: string; from: string | null; to: string | null };

/** Old → new per field. Inserts list the new values, deletes the old ones. */
export function auditChanges(action: string, oldValues: Values | null, newValues: Values | null, lk: AuditLookups): Change[] {
  const o = oldValues ?? {};
  const n = newValues ?? {};
  const keys = [...new Set([...Object.keys(o), ...Object.keys(n)])].filter((k) => !HIDDEN.has(k));
  return keys.map((k) => ({
    field: k,
    label: fieldLabel(k),
    from: action === 'insert' ? null : formatValue(k, o[k], lk),
    to: action === 'delete' ? null : formatValue(k, n[k], lk),
  }));
}
