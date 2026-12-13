import { IBM_Plex_Sans_Arabic, Inter } from 'next/font/google';

// One family everywhere for readability (maison-ui-design Step 2):
// Inter for Latin text, IBM Plex Sans Arabic for Arabic glyphs (Inter has none).
export const latin = Inter({
  subsets: ['latin'],
  variable: '--font-latin',
  display: 'swap',
});

export const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body-arabic',
  display: 'swap',
});

export const fontVariables = [latin, arabic].map((f) => f.variable).join(' ');

/** Inline style that picks the right families for a locale. Headings and body share one family. */
export function fontStyle(locale: 'en' | 'ar') {
  const family =
    locale === 'ar'
      ? 'var(--font-body-arabic), var(--font-latin), system-ui, sans-serif'
      : 'var(--font-latin), var(--font-body-arabic), system-ui, sans-serif';
  return { '--font-display-family': family, '--font-body-family': family };
}
