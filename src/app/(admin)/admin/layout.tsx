import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import { fontStyle, fontVariables } from '@/lib/fonts';
import '../../globals.css';

export const metadata: Metadata = {
  title: { default: 'MSM Menu Admin', template: '%s — MSM Menu Admin' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#0e3b2c', width: 'device-width', initialScale: 1 };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVariables} style={fontStyle('en', 'plain') as React.CSSProperties} suppressHydrationWarning>
      <body className="min-h-dvh" suppressHydrationWarning>
        <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        {children}
        <Toaster position="bottom-right" richColors closeButton visibleToasts={3}
          toastOptions={{ style: { fontFamily: 'var(--font-body-family)', borderRadius: '14px' } }} />
      </body>
    </html>
  );
}
