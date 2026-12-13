import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLockup } from '@/components/brand/Monogram';
import { fontStyle, fontVariables } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = { title: 'Page not found — Maison Samira Maatouk' };

/** 404 for URLs that match no route at all (several root layouts, so no shared not-found). */
export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr" className={fontVariables} style={fontStyle('en') as React.CSSProperties} suppressHydrationWarning>
      <body className="grid min-h-dvh place-items-center bg-brand px-6 text-center text-brand-contrast" suppressHydrationWarning>
        <main className="max-w-sm">
          <BrandLockup name="Maison Samira Maatouk" tagline="The Art of the Blend" />
          <h1 className="mt-10 text-[30px] text-brand-contrast">We couldn’t find that page</h1>
          <p className="mt-2 text-brand-contrast/80" lang="ar" dir="rtl">لم نتمكن من العثور على هذه الصفحة</p>
          <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-[var(--radius-control)] bg-gold px-5 font-medium text-brand-deep">
            See all branches
          </Link>
        </main>
      </body>
    </html>
  );
}
