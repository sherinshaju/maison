import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { MenuSettings } from '../keys';

export type Term = { key: string; name_en: string; name_ar: string; icon?: string; display_order: number };
export type SettingsData = { settings: MenuSettings; labels: Term[]; allergens: Term[] };

export async function getSettingsData(): Promise<SettingsData> {
  const supabase = await createClient();
  const [settings, labels, allergens] = await Promise.all([
    supabase.from('settings').select('show_sold_out, show_empty_categories, show_price_decimals').maybeSingle(),
    supabase.from('dietary_labels').select('key, name_en, name_ar, icon, display_order').order('display_order'),
    supabase.from('allergens').select('key, name_en, name_ar, display_order').order('display_order'),
  ]);
  for (const r of [settings, labels, allergens]) if (r.error) throw r.error;
  const s = (settings.data ?? {}) as Partial<MenuSettings>;
  return {
    // Defaults match the migration (D14: sold-out shown).
    settings: { show_sold_out: s.show_sold_out ?? true, show_empty_categories: s.show_empty_categories ?? false, show_price_decimals: s.show_price_decimals ?? false },
    labels: (labels.data ?? []) as Term[],
    allergens: (allergens.data ?? []) as Term[],
  };
}
