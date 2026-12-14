import type { ReactNode } from 'react';
import { fontStyle, fontVariables } from '@/lib/fonts';
import { dirOf, type Locale } from '@/i18n/config';

/** <html> for the public menu in one locale (each locale is its own root layout). */
export function PublicRoot({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale} dir={dirOf(locale)} className={`${fontVariables} scroll-pt-[136px] lg:scroll-pt-24`} style={fontStyle(locale) as React.CSSProperties} suppressHydrationWarning>
      <body className="min-h-dvh" suppressHydrationWarning>
        <a href="#menu" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
          {locale === 'ar' ? 'انتقل إلى القائمة' : 'Skip to menu'}
        </a>
        {children}
      </body>
    </html>
  );
}
