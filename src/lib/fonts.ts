import { IBM_Plex_Sans_Arabic, Inter, Marcellus, Reem_Kufi } from 'next/font/google';

// Body: Inter (Latin) and IBM Plex Sans Arabic. Display (headings, product names, the brand
// lockup): Marcellus (Latin) and Reem Kufi (Arabic), chosen by the owner on 14 Dec 2026.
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

export const displayLatin = Marcellus({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display-latin',
  display: 'swap',
});

// Not preloaded: English menus never download it, Arabic menus fetch it on first use.
export const displayArabic = Reem_Kufi({
  subsets: ['arabic'],
  variable: '--font-display-arabic',
  display: 'swap',
  preload: false,
});

export const fontVariables = [latin, arabic, displayLatin, displayArabic].map((f) => f.variable).join(' ');

/**
 * Inline style that picks the families for a locale.
 * `brand` uses the display faces for headings (customer menu, sign-in);
 * `plain` keeps one family everywhere (admin dashboard: dense, used all day).
 */
export function fontStyle(locale: 'en' | 'ar', display: 'brand' | 'plain' = 'brand') {
  const ar = locale === 'ar';
  const body = ar
    ? 'var(--font-body-arabic), var(--font-latin), system-ui, sans-serif'
    : 'var(--font-latin), var(--font-body-arabic), system-ui, sans-serif';
  if (display === 'plain') {
    return { '--font-display-family': body, '--font-body-family': body, '--display-weight': '600', '--display-tracking': ar ? '0' : '-0.02em' };
  }
  const heading = ar
    ? 'var(--font-display-arabic), var(--font-display-latin), var(--font-body-arabic), serif'
    : 'var(--font-display-latin), var(--font-display-arabic), Georgia, serif';
  // Marcellus ships one weight; Reem Kufi reads best a step above regular.
  return { '--font-display-family': heading, '--font-body-family': body, '--display-weight': ar ? '500' : '400', '--display-tracking': '0' };
}
