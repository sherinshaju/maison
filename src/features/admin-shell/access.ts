// Permission rules shared by the sidebar, pages and dashboard shortcuts, so a link is shown
// exactly when the page behind it will open.
type Perms = Set<string>;

export const canViewQr = (p: Perms) => p.has('qr.view') || p.has('qr.manage');
export const canOpenBranchMenu = (p: Perms) => p.has('products.manage') || p.has('pricing.edit_branch');
export const canEditAvailability = (p: Perms) => p.has('availability.edit');
export const canSeeAnalytics = (p: Perms) => p.has('analytics.view_all') || p.has('analytics.view_branch');
export const canSeePromotions = (p: Perms) =>
  ['offers.manage_global', 'offers.manage_branch', 'banners.manage_global', 'banners.manage_branch'].some((k) => p.has(k));
export const canSeeCatalogue = (p: Perms) => p.has('products.manage') || p.has('categories.manage');
