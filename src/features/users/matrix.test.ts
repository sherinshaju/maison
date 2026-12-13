import { describe, expect, it } from 'vitest';
import { changeSummary, diffMatrix, groupPermissions, toggleGrant } from './matrix';
import { editUserSchema, inviteUserSchema } from './schemas';

const SA = 'super';
const BM = 'branch-manager';
const ST = 'staff';

describe('diffMatrix', () => {
  const initial = { [SA]: ['users.manage'], [BM]: ['availability.edit', 'pricing.edit_branch'], [ST]: ['availability.edit'] };

  it('finds nothing when unchanged', () => {
    expect(diffMatrix(initial, structuredClone(initial), [SA])).toEqual([]);
  });
  it('lists additions and removals per role', () => {
    const next = { ...initial, [BM]: ['availability.edit', 'offers.manage_branch'] };
    expect(diffMatrix(initial, next, [SA])).toEqual([
      { roleId: BM, permissionKey: 'offers.manage_branch', granted: true },
      { roleId: BM, permissionKey: 'pricing.edit_branch', granted: false },
    ]);
  });
  it('never changes locked roles', () => {
    expect(diffMatrix(initial, { ...initial, [SA]: [] }, [SA])).toEqual([]);
  });
  it('handles roles missing on one side', () => {
    expect(diffMatrix({}, { [ST]: ['audit.view'] })).toEqual([{ roleId: ST, permissionKey: 'audit.view', granted: true }]);
  });
  it('toggling on then off cancels out', () => {
    const on = toggleGrant(initial, ST, 'audit.view', true);
    expect(on[ST]).toEqual(['availability.edit', 'audit.view']);
    expect(toggleGrant(on, ST, 'audit.view', true)[ST]).toEqual(['availability.edit', 'audit.view']);
    expect(diffMatrix(initial, toggleGrant(on, ST, 'audit.view', false))).toEqual([]);
  });
  it('summarises changes', () => {
    expect(changeSummary([])).toBe('No unsaved changes');
    expect(changeSummary([{ roleId: BM, permissionKey: 'a.b', granted: true }, { roleId: ST, permissionKey: 'a.b', granted: true }]))
      .toBe('2 unsaved changes to 2 roles');
  });
});

describe('groupPermissions', () => {
  it('groups by group_name in sort order', () => {
    const groups = groupPermissions([
      { key: 'audit.view', label: 'View audit log', group_name: 'Insights', sort_order: 52 },
      { key: 'products.manage', label: 'Manage products', group_name: 'Menu', sort_order: 10 },
      { key: 'media.manage', label: 'Manage media', group_name: 'Menu', sort_order: 12 },
    ]);
    expect(groups.map((g) => [g.group, g.items.map((i) => i.key)])).toEqual([
      ['Menu', ['products.manage', 'media.manage']],
      ['Insights', ['audit.view']],
    ]);
  });
});

describe('user schemas', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  it('requires a branch for branch roles only', async () => {
    await expect(inviteUserSchema.validate({ email: 'a@msm.ae', roleId: id, roleScope: 'branch', branchIds: [] })).rejects.toThrow('Choose at least one branch');
    await expect(inviteUserSchema.validate({ email: 'a@msm.ae', roleId: id, roleScope: 'global', branchIds: [] })).resolves.toBeTruthy();
  });
  it('normalises the email', async () => {
    expect((await inviteUserSchema.validate({ email: '  Sara@MSM.ae ', roleId: id })).email).toBe('sara@msm.ae');
  });
  it('rejects unknown statuses', async () => {
    await expect(editUserSchema.validate({ userId: id, roleId: id, status: 'banned' })).rejects.toThrow();
  });
});
