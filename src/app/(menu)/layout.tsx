import type { Metadata, Viewport } from 'next';
import { PublicRoot } from '@/features/public-menu/components/PublicRoot';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'Maison Samira Maatouk — Menu', template: '%s — Maison Samira Maatouk' },
  description: 'The digital menu of Maison Samira Maatouk, restaurant & café.',
};

export const viewport: Viewport = { themeColor: '#0e3b2c', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicRoot locale="en">{children}</PublicRoot>;
}
