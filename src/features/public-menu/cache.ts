// Cache tags for public menus (maison-menu-engine §7). Shared by the loader and admin actions.
export const menuTags = {
  all: 'menu:all',
  slug: (slug: string) => `menu:slug:${slug}`,
  branch: (branchId: string) => `menu:branch:${branchId}`,
} as const;
