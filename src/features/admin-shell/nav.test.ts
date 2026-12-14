import { describe, expect, it } from 'vitest';
import { canEditAvailability, canOpenBranchMenu, canViewQr } from './access';
import { visibleNav } from './nav';

// Default grants from supabase/seed.sql + migration 0011. If a role's defaults change, update both.
const ROLES: Record<string, string[]> = {
  superAdmin: ['products.manage', 'categories.manage', 'media.manage', 'pricing.edit_default', 'pricing.edit_branch',
    'availability.edit', 'offers.manage_global', 'offers.manage_branch', 'banners.manage_global', 'banners.manage_branch',
    'branches.manage', 'branches.edit_contact', 'qr.view', 'qr.manage', 'analytics.view_all', 'analytics.view_branch',
    'audit.view', 'users.manage', 'settings.manage'],
  menuManager: ['products.manage', 'categories.manage', 'media.manage', 'pricing.edit_default', 'pricing.edit_branch',
    'availability.edit', 'offers.manage_global', 'offers.manage_branch', 'banners.manage_global', 'banners.manage_branch',
    'analytics.view_all', 'analytics.view_branch', 'audit.view', 'qr.view'],
  branchManager: ['pricing.edit_branch', 'availability.edit', 'offers.manage_branch', 'banners.manage_branch',
    'branches.edit_contact', 'analytics.view_branch', 'qr.view'],
  staff: ['availability.edit'],
};

const labels = (role: keyof typeof ROLES) => visibleNav(new Set(ROLES[role])).map((i) => i.label);

describe('sidebar per role (only what the role\'s permissions allow)', () => {
  it('Super Admin sees every section', () => {
    expect(labels('superAdmin')).toHaveLength(15);
  });

  it('Menu Manager sees menu, promotions, QR and insights, not branches admin, users or settings', () => {
    expect(labels('menuManager')).toEqual(['Dashboard', 'Availability', 'Products', 'Categories', 'Branch menu & pricing',
      'Media library', 'Offers & promotions', 'Banners', 'QR codes', 'Analytics', 'Audit log']);
  });

  it('Branch Manager sees their branch work only', () => {
    expect(labels('branchManager')).toEqual(['Dashboard', 'Availability', 'Branch menu & pricing', 'Offers & promotions',
      'Banners', 'Branches', 'QR codes', 'Reviews & branch links', 'Analytics']);
  });

  it('Staff sees only the dashboard and availability', () => {
    expect(labels('staff')).toEqual(['Dashboard', 'Availability']);
  });
});

describe('dashboard shortcuts match the pages they open', () => {
  it('Staff gets the sold-out shortcut, not the branch menu or QR', () => {
    const p = new Set(ROLES.staff);
    expect([canOpenBranchMenu(p), canEditAvailability(p), canViewQr(p)]).toEqual([false, true, false]);
  });
  it('Branch Manager gets the branch menu and QR', () => {
    const p = new Set(ROLES.branchManager);
    expect([canOpenBranchMenu(p), canViewQr(p)]).toEqual([true, true]);
  });
});
