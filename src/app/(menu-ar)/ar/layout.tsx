import type { Metadata, Viewport } from 'next';
import { PublicRoot } from '@/features/public-menu/components/PublicRoot';
import '../../globals.css';

export const metadata: Metadata = {
  title: { default: 'ميزون سميرة معتوق — القائمة', template: '%s — ميزون سميرة معتوق' },
  description: 'قائمة ميزون سميرة معتوق الرقمية',
};

export const viewport: Viewport = { themeColor: '#0e3b2c', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicRoot locale="ar">{children}</PublicRoot>;
}
