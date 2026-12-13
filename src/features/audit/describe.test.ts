import { describe, expect, it } from 'vitest';
import { describeAudit, type AuditRow } from './describe';
import { auditChanges, emptyLookups, type AuditLookups } from './values';
import { auditRpcArgs, parseAuditFilters } from './filters';

const P = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const U = '33333333-3333-3333-3333-333333333333';
const R1 = '44444444-4444-4444-4444-444444444444';
const R2 = '55555555-5555-5555-5555-555555555555';

const lk: AuditLookups = {
  ...emptyLookups(),
  products: new Map([[P, 'Cappuccino']]),
  branches: new Map([[B, 'BAS Mall']]),
  users: new Map([[U, 'sara@msm.ae']]),
  roles: new Map([[R1, 'Staff'], [R2, 'Branch Manager']]),
  permissions: new Map([['availability.edit', 'Mark sold out / available']]),
};

const row = (r: Partial<AuditRow>): AuditRow => ({ action: 'update', entity_type: 'products', entity_id: P, branch_id: null, old_values: null, new_values: null, ...r });
const norm = (s: string) => s.replace(/\s/g, ' ');

describe('describeAudit — branch menu', () => {
  it('describes a branch price change', () => {
    expect(norm(describeAudit(row({ entity_type: 'branch_products', branch_id: B, old_values: { custom_price: 22 }, new_values: { custom_price: 24 } }), lk)))
      .toBe('Branch price for Cappuccino at BAS Mall: AED 22 → AED 24');
  });
  it('describes moving from the default to a custom price and back', () => {
    expect(norm(describeAudit(row({ entity_type: 'branch_products', branch_id: B, old_values: { custom_price: null }, new_values: { custom_price: 24.5 } }), lk)))
      .toBe('Branch price for Cappuccino at BAS Mall: default price → AED 24.50');
    expect(norm(describeAudit(row({ entity_type: 'branch_products', branch_id: B, old_values: { custom_price: 24 }, new_values: { custom_price: null } }), lk)))
      .toBe('Branch price for Cappuccino at BAS Mall reset to the default price (was AED 24)');
  });
  it('describes sold out and available', () => {
    expect(describeAudit(row({ entity_type: 'branch_products', branch_id: B, old_values: { is_available: true }, new_values: { is_available: false } }), lk))
      .toBe('Marked Cappuccino sold out at BAS Mall');
    expect(describeAudit(row({ entity_type: 'branch_products', branch_id: B, new_values: { is_available: true } }), lk))
      .toBe('Marked Cappuccino available at BAS Mall');
  });
  it('describes assignment', () => {
    expect(describeAudit(row({ entity_type: 'branch_products', action: 'insert', branch_id: B, new_values: { is_assigned: true } }), lk))
      .toBe('Added Cappuccino to the BAS Mall menu');
    expect(describeAudit(row({ entity_type: 'branch_products', branch_id: B, new_values: { is_assigned: false } }), lk))
      .toBe('Removed Cappuccino from the BAS Mall menu');
  });
  it('falls back to short ids when names are unknown', () => {
    expect(describeAudit(row({ entity_type: 'branch_products', entity_id: 'abcdef12-0000', branch_id: 'fedcba98-0000', new_values: { is_available: false } }), lk))
      .toBe('Marked product abcdef12 sold out at branch fedcba98');
  });
});

describe('describeAudit — other records', () => {
  it('describes products', () => {
    expect(describeAudit(row({ action: 'insert', new_values: { slug: 'cappuccino' } }), lk)).toBe('Created product Cappuccino');
    expect(norm(describeAudit(row({ old_values: { base_price: 20 }, new_values: { base_price: 22 } }), lk))).toBe('Default price for Cappuccino: AED 20 → AED 22');
    expect(describeAudit(row({ old_values: { status: 'draft' }, new_values: { status: 'active' } }), lk)).toBe('Product Cappuccino: Draft → Active');
    expect(describeAudit(row({ new_values: { is_featured: true } }), lk)).toBe('Edited product Cappuccino (featured)');
  });
  it('uses the name stored in a translation row', () => {
    expect(describeAudit(row({ entity_type: 'product_translations', entity_id: 'gone', action: 'insert', new_values: { locale: 'ar', name: 'كابتشينو' } }), lk))
      .toBe('Added Arabic text for product كابتشينو');
  });
  it('describes users, roles and permissions', () => {
    expect(describeAudit(row({ entity_type: 'user_roles', entity_id: U, old_values: { role_id: R1 }, new_values: { role_id: R2 } }), lk))
      .toBe('Changed sara@msm.ae’s role: Staff → Branch Manager');
    expect(describeAudit(row({ entity_type: 'user_branches', entity_id: U, action: 'insert', branch_id: B, new_values: { user_id: U, branch_id: B } }), lk))
      .toBe('Gave sara@msm.ae access to BAS Mall');
    expect(describeAudit(row({ entity_type: 'role_permissions', entity_id: R1, action: 'delete', old_values: { role_id: R1, permission_key: 'availability.edit' } }), lk))
      .toBe('Stopped Staff from “Mark sold out / available”');
    expect(describeAudit(row({ entity_type: 'profiles', entity_id: U, new_values: { status: 'disabled' } }), lk)).toBe('Disabled sara@msm.ae');
  });
  it('describes settings and branches', () => {
    expect(describeAudit(row({ entity_type: 'settings', entity_id: 'true', new_values: { show_sold_out: false } }), lk)).toBe('Sold-out items are now hidden from menus');
    expect(describeAudit(row({ entity_type: 'branches', entity_id: B, branch_id: B, new_values: { status: 'inactive' } }), lk)).toBe('Deactivated branch BAS Mall');
  });
});

describe('auditChanges', () => {
  it('lists old → new for updates and hides bookkeeping', () => {
    const changes = auditChanges('update', { custom_price: 22, updated_at: 'x' }, { custom_price: null, updated_at: 'y' }, lk);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ field: 'custom_price', label: 'Branch price', to: 'Default price' });
    expect(norm(changes[0].from ?? '')).toBe('AED 22');
  });
  it('lists only new values for inserts and old values for deletes', () => {
    expect(auditChanges('insert', null, { is_available: false }, lk)).toEqual([{ field: 'is_available', label: 'Availability', from: null, to: 'Sold out' }]);
    expect(auditChanges('delete', { role_id: R1 }, null, lk)).toEqual([{ field: 'role_id', label: 'Role', from: 'Staff', to: null }]);
  });
});

describe('audit filters', () => {
  it('keeps only valid values', () => {
    expect(parseAuditFilters({ entity: 'drop table', branch: B, actor: 'x', from: '2026-12-05', to: '2026-12-01', page: '3' }, [B]))
      .toEqual({ entity: null, branch: B, actor: null, from: '2026-12-01', to: '2026-12-05', page: 3 });
    expect(parseAuditFilters({ branch: B }, []).branch).toBeNull();
  });
  it('builds RPC arguments in Dubai time with 50 per page', () => {
    const args = auditRpcArgs(parseAuditFilters({ from: '2026-12-01', to: '2026-12-01', page: '2' }, []));
    expect(args).toMatchObject({ p_from: '2026-11-30T20:00:00.000Z', p_to: '2026-12-01T20:00:00.000Z', p_limit: 50, p_offset: 50 });
  });
});
