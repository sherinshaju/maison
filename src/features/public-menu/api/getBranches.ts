import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import type { Locale } from '@/i18n/config';
import { menuTags } from '../cache';

export type PublicBranch = { slug: string; name: string; address: string | null };

const FIXTURE: Record<Locale, PublicBranch[]> = {
  en: [
    ['galleria-mall', 'Galleria Mall'], ['bas-mall', 'BAS Mall'], ['reem-hospital', 'Reem Hospital'],
    ['bawabat-al-sharq', 'Bawabat Al Sharq Mall'], ['zayed-airport', 'Zayed International Airport'],
    ['ssmc', 'Sheikh Shakhbout Medical City'], ['khalidiya', 'Khalidiya'],
  ].map(([slug, name]) => ({ slug, name, address: 'Abu Dhabi' })),
  ar: [
    ['galleria-mall', 'غاليريا مول'], ['bas-mall', 'باس مول'], ['reem-hospital', 'مستشفى ريم'],
    ['bawabat-al-sharq', 'بوابة الشرق مول'], ['zayed-airport', 'مطار زايد الدولي'],
    ['ssmc', 'مدينة الشيخ شخبوط الطبية'], ['khalidiya', 'الخالدية'],
  ].map(([slug, name]) => ({ slug, name, address: 'أبوظبي' })),
};

/** Active branches for the root page. */
export async function getPublicBranches(locale: Locale): Promise<PublicBranch[]> {
  'use cache';
  cacheTag(menuTags.all);
  if (process.env.MENU_FIXTURES === '1' && process.env.NODE_ENV !== 'production') {
    cacheLife('minutes');
    return FIXTURE[locale];
  }
  const { data, error } = await createPublicClient().rpc('public_branches', { p_locale: locale });
  if (error) {
    // The root page is a convenience; never fail a build or a visit because of it.
    console.error(`public_branches failed: ${error.code ?? ''} ${error.message}`);
    cacheLife('seconds');
    return [];
  }
  cacheLife('minutes');
  return (data as PublicBranch[]) ?? [];
}
