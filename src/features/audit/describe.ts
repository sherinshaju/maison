// Plain-English one-line descriptions of audit rows (spec §15), e.g.
// "Branch price for Cappuccino at BAS Mall: AED 22 → AED 24". Pure — tested in describe.test.ts.
import { capitalise, fieldLabel, money, shortId, type AuditLookups, type Json, type Values } from './values';

export type AuditRow = {
  action: string;
  entity_type: string;
  entity_id: string | null;
  branch_id: string | null;
  old_values: Values | null;
  new_values: Values | null;
};

const VERB: Record<string, string> = { insert: 'Created', update: 'Edited', delete: 'Deleted' };

const str = (v: Json | undefined) => (typeof v === 'string' && v.trim() ? v : null);

function fieldsList(n: Values): string {
  const keys = Object.keys(n).filter((k) => !['updated_at', 'updated_by'].includes(k));
  return keys.length ? ` (${keys.map((k) => fieldLabel(k).toLowerCase()).join(', ')})` : '';
}

function branchMenu(row: AuditRow, product: string, branch: string): string {
  const o = row.old_values ?? {};
  const n = row.new_values ?? {};
  if (row.action === 'delete') return `Removed ${product} from the ${branch} menu`;
  if (row.action === 'insert') {
    if (n.is_assigned === false) return `Set up ${product} for ${branch} (not on the menu yet)`;
    return `Added ${product} to the ${branch} menu${n.custom_price != null ? ` at ${money(n.custom_price)}` : ''}`;
  }
  const parts: string[] = [];
  if ('custom_price' in n) {
    parts.push(n.custom_price == null
      ? `Branch price for ${product} at ${branch} reset to the default price (was ${money(o.custom_price)})`
      : `Branch price for ${product} at ${branch}: ${money(o.custom_price, 'default price')} → ${money(n.custom_price)}`);
  }
  if ('is_available' in n) parts.push(n.is_available ? `Marked ${product} available at ${branch}` : `Marked ${product} sold out at ${branch}`);
  if ('is_assigned' in n) parts.push(n.is_assigned ? `Added ${product} to the ${branch} menu` : `Removed ${product} from the ${branch} menu`);
  if ('display_order' in n) parts.push(`Moved ${product} on the ${branch} menu`);
  return parts.length ? parts.join('; ') : `Changed ${product} at ${branch}`;
}

/** Created / deleted / status change / price change / "Edited X (fields)" for a main record. */
function record(row: AuditRow, kind: string, name: string): string {
  const o = row.old_values ?? {};
  const n = row.new_values ?? {};
  if (row.action === 'insert') return `Created ${kind} ${name}`;
  if (row.action === 'delete') return `Deleted ${kind} ${name}`;
  const parts: string[] = [];
  if ('base_price' in n) parts.push(`Default price for ${name}: ${money(o.base_price, '—')} → ${money(n.base_price, '—')}`);
  if ('status' in n) parts.push(`${capitalise(kind)} ${name}: ${capitalise(String(o.status ?? '—'))} → ${capitalise(String(n.status ?? '—'))}`);
  const rest = Object.fromEntries(Object.entries(n).filter(([k]) => k !== 'base_price' && k !== 'status'));
  if (Object.keys(rest).length || !parts.length) parts.push(`Edited ${kind} ${name}${fieldsList(rest)}`);
  return parts.join('; ');
}

function translation(row: AuditRow, kind: string, name: string): string {
  const v = row.new_values ?? row.old_values ?? {};
  const lang = v.locale === 'ar' ? 'Arabic' : v.locale === 'en' ? 'English' : '';
  const what = `${lang ? `${lang} ` : ''}text`;
  if (row.action === 'insert') return `Added ${what} for ${kind} ${name}`;
  if (row.action === 'delete') return `Removed ${what} from ${kind} ${name}`;
  return `Edited the ${what} of ${kind} ${name}${fieldsList(row.new_values ?? {})}`;
}

const SETTING_TEXT: Record<string, [string, string]> = {
  show_sold_out: ['Sold-out items now show on menus (dimmed)', 'Sold-out items are now hidden from menus'],
  show_empty_categories: ['Empty categories now show on menus', 'Empty categories are now hidden from menus'],
  show_price_decimals: ['Prices now always show decimals', 'Prices now hide .00'],
};

export function describeAudit(row: AuditRow, lk: AuditLookups): string {
  const o = row.old_values ?? {};
  const n = row.new_values ?? {};
  const v: Values = { ...o, ...n };
  const id = row.entity_id ?? '';
  const branch = row.branch_id ? lk.branches.get(row.branch_id) ?? `branch ${shortId(row.branch_id)}` : 'a branch';
  const product = lk.products.get(id) ?? str(v.name) ?? `product ${shortId(id)}`;
  const category = lk.categories.get(id) ?? str(v.name) ?? `category ${shortId(id)}`;
  const offer = lk.offers.get(id) ?? str(v.title) ?? `offer ${shortId(id)}`;
  const banner = lk.banners.get(id) ?? str(v.title) ?? `banner ${shortId(id)}`;
  const user = lk.users.get(id) ?? str(v.email) ?? `user ${shortId(id)}`;
  const role = lk.roles.get(row.entity_id ?? '') ?? `role ${shortId(id)}`;

  switch (row.entity_type) {
    case 'branch_products': return branchMenu(row, product, branch);
    case 'products': return record(row, 'product', product);
    case 'product_translations': return translation(row, 'product', product);
    case 'product_media':
      if (row.action === 'insert') return `Added a photo to ${product}`;
      if (row.action === 'delete') return `Removed a photo from ${product}`;
      return n.is_primary === true ? `Changed the main photo of ${product}` : `Changed the photos of ${product}`;
    case 'categories': return record(row, 'category', category);
    case 'category_translations': return translation(row, 'category', category);
    case 'offers': return record(row, 'offer', offer);
    case 'offer_translations': return translation(row, 'offer', offer);
    case 'banners': return record(row, 'banner', banner);
    case 'offer_branches':
    case 'banner_branches': {
      const what = row.entity_type === 'offer_branches' ? `offer ${offer}` : `banner ${banner}`;
      if (row.action === 'insert') return `Showed ${what} at ${branch}`;
      if (row.action === 'delete') return `Stopped showing ${what} at ${branch}`;
      return `Changed where ${what} shows`;
    }
    case 'branches':
    case 'branch_translations': {
      const name = lk.branches.get(row.branch_id ?? id) ?? str(v.name) ?? `branch ${shortId(row.branch_id ?? id)}`;
      if (row.entity_type === 'branch_translations') return translation(row, 'branch', name);
      if (row.action === 'update' && 'status' in n) return n.status === 'active' ? `Activated branch ${name}` : `Deactivated branch ${name}`;
      if (row.action === 'update' && 'google_review_url' in n) return `Changed the Google review link for ${name}`;
      return record(row, 'branch', name);
    }
    case 'media':
      if (row.action === 'insert') return 'Uploaded a file to the media library';
      if (row.action === 'delete') return 'Deleted a file from the media library';
      return `Edited media details${fieldsList(n)}`;
    case 'user_roles': {
      const to = lk.roles.get(String(n.role_id ?? '')) ?? 'a new';
      if (row.action === 'insert') return `Gave ${user} the ${to} role`;
      if (row.action === 'delete') return `Removed the role from ${user}`;
      return `Changed ${user}’s role: ${lk.roles.get(String(o.role_id ?? '')) ?? '—'} → ${to}`;
    }
    case 'user_branches':
      if (row.action === 'insert') return `Gave ${user} access to ${branch}`;
      if (row.action === 'delete') return `Removed ${user}’s access to ${branch}`;
      return `Changed ${user}’s branches`;
    case 'role_permissions': {
      const perm = lk.permissions.get(String(v.permission_key ?? '')) ?? String(v.permission_key ?? 'a permission');
      if (row.action === 'insert') return `Allowed ${role} to “${perm}”`;
      if (row.action === 'delete') return `Stopped ${role} from “${perm}”`;
      return `Changed permissions of ${role}`;
    }
    case 'profiles':
      if (row.action === 'insert') return `Added user ${user}`;
      if (row.action === 'delete') return `Removed user ${user}`;
      if ('status' in n) return n.status === 'disabled' ? `Disabled ${user}` : `Re-activated ${user}`;
      return `Edited user ${user}${fieldsList(n)}`;
    case 'settings': {
      const parts = Object.keys(SETTING_TEXT).filter((k) => k in n).map((k) => SETTING_TEXT[k][n[k] ? 0 : 1]);
      return parts.length ? parts.join('; ') : 'Changed menu settings';
    }
    default:
      return `${VERB[row.action] ?? 'Changed'} ${row.entity_type.replace(/_/g, ' ')}${id ? ` ${shortId(id)}` : ''}`;
  }
}
