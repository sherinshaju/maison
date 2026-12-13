export const locales = ['en', 'ar'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

/** Public URL path for a branch menu in a locale (architecture plan §5). */
export function menuPath(slug: string, locale: Locale): string {
  return locale === 'ar' ? `/ar/${slug}` : `/${slug}`;
}
