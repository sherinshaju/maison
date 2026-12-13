// Keys for dietary labels and allergens (DB check: ^[a-z_]+$). Pure.
import { slugify } from '@/lib/validation';

/** "Gluten-free" → "gluten_free", "Tree nuts 2" → "tree_nuts". Empty when no usable letters. */
export function keyFromName(name: string): string {
  return slugify(name)
    .replace(/[0-9]/g, '')
    .replace(/-+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export const MENU_SETTINGS = [
  {
    key: 'show_sold_out',
    label: 'Show sold-out items',
    on: 'Sold-out items stay on the menu, dimmed and marked “Sold out”.',
    off: 'Sold-out items are hidden until they’re available again.',
  },
  {
    key: 'show_empty_categories',
    label: 'Show empty categories',
    on: 'Categories with nothing available still appear on the menu.',
    off: 'Categories with no items to show are hidden.',
  },
  {
    key: 'show_price_decimals',
    label: 'Always show price decimals',
    on: 'Prices always show two decimals, e.g. AED 22.00.',
    off: 'Whole prices show without decimals, e.g. AED 22 (AED 22.50 still shows its decimals).',
  },
] as const;

export type MenuSettingKey = (typeof MENU_SETTINGS)[number]['key'];
export type MenuSettings = Record<MenuSettingKey, boolean>;
