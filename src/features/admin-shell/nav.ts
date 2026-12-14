import {
  BarChart3, ClipboardList, Image as ImageIcon, LayoutDashboard, Layers, MapPinned, Megaphone, QrCode, Settings,
  Star, Store, Tags, ToggleRight, UtensilsCrossed, Users, type LucideIcon,
} from 'lucide-react';

export type NavItem = { href: string; label: string; icon: LucideIcon; any?: string[]; group: 'Menu' | 'Promotions' | 'Branches' | 'Insights' | 'Admin' | 'Home' };

/**
 * Admin navigation (spec §3.2) + the quick Availability screen. `any`: shown if the user has one of these
 * permissions. Each page checks the same permissions again on the server (nav.test.ts keeps them in step).
 */
export const NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, group: 'Home' },
  { href: '/admin/availability', label: 'Availability', icon: ToggleRight, any: ['availability.edit'], group: 'Home' },
  { href: '/admin/products', label: 'Products', icon: UtensilsCrossed, any: ['products.manage'], group: 'Menu' },
  { href: '/admin/categories', label: 'Categories', icon: Layers, any: ['categories.manage'], group: 'Menu' },
  { href: '/admin/pricing', label: 'Branch menu & pricing', icon: Tags, any: ['pricing.edit_branch', 'products.manage'], group: 'Menu' },
  { href: '/admin/media', label: 'Media library', icon: ImageIcon, any: ['media.manage'], group: 'Menu' },
  { href: '/admin/offers', label: 'Offers & promotions', icon: Megaphone, any: ['offers.manage_global', 'offers.manage_branch'], group: 'Promotions' },
  { href: '/admin/banners', label: 'Banners', icon: Store, any: ['banners.manage_global', 'banners.manage_branch'], group: 'Promotions' },
  { href: '/admin/branches', label: 'Branches', icon: MapPinned, any: ['branches.manage', 'branches.edit_contact'], group: 'Branches' },
  { href: '/admin/qr', label: 'QR codes', icon: QrCode, any: ['qr.view', 'qr.manage'], group: 'Branches' },
  { href: '/admin/reviews', label: 'Reviews & branch links', icon: Star, any: ['branches.manage', 'branches.edit_contact'], group: 'Branches' },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, any: ['analytics.view_all', 'analytics.view_branch'], group: 'Insights' },
  { href: '/admin/audit', label: 'Audit log', icon: ClipboardList, any: ['audit.view'], group: 'Insights' },
  { href: '/admin/users', label: 'Users & roles', icon: Users, any: ['users.manage'], group: 'Admin' },
  { href: '/admin/settings', label: 'Settings', icon: Settings, any: ['settings.manage'], group: 'Admin' },
];

export function visibleNav(permissions: Set<string>): NavItem[] {
  return NAV.filter((item) => !item.any || item.any.some((p) => permissions.has(p)));
}
