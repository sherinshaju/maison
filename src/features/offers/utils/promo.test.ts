import { describe, expect, it } from 'vitest';
import { affectedBranchNames, menusToRevalidate, mergeRevalidate, resolveTargets, scopeProblem, targetLabel, uniqueIds } from './promo';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const branches = [
  { id: A, name: 'BAS Mall', status: 'active' as const },
  { id: B, name: 'Marina', status: 'active' as const },
  { id: C, name: 'Closed one', status: 'inactive' as const },
];

describe('scope rule (plan D12)', () => {
  it('global with no branch rows means all branches', () => {
    expect(resolveTargets({ scope: 'global', branchIds: [] })).toBe('all');
    expect(targetLabel({ scope: 'global', branchIds: [] }, branches)).toBe('All branches');
  });
  it('global with rows means those branches', () => {
    expect(resolveTargets({ scope: 'global', branchIds: [A, A, B] })).toEqual([A, B]);
    expect(targetLabel({ scope: 'global', branchIds: [B] }, branches)).toBe('Marina');
  });
  it('branch scope means its rows', () => {
    expect(resolveTargets({ scope: 'branch', branchIds: [A] })).toEqual([A]);
    expect(targetLabel({ scope: 'branch', branchIds: [] }, branches)).toBe('No branches');
  });
  it('names affected branches, skipping inactive ones for "all"', () => {
    expect(affectedBranchNames({ scope: 'global', branchIds: [] }, branches)).toEqual(['BAS Mall', 'Marina']);
    expect(affectedBranchNames({ scope: 'branch', branchIds: [C] }, branches)).toEqual(['Closed one']);
  });
  it('dedupes ids and drops empties', () => {
    expect(uniqueIds([A, '', A, B])).toEqual([A, B]);
  });
});

describe('which menus to revalidate', () => {
  it('refreshes every menu for unrestricted global content', () => {
    expect(menusToRevalidate(null, { scope: 'global', branchIds: [], status: 'active' })).toEqual({ all: true });
  });
  it('includes previously targeted branches when targets change', () => {
    expect(menusToRevalidate(
      { scope: 'branch', branchIds: [A], status: 'active' },
      { scope: 'branch', branchIds: [B], status: 'active' },
    )).toEqual({ branchIds: [A, B] });
  });
  it('refreshes all menus when moving from all branches to some', () => {
    expect(menusToRevalidate({ scope: 'global', branchIds: [], status: 'active' }, { scope: 'global', branchIds: [A], status: 'active' })).toEqual({ all: true });
  });
  it('skips menus when neither state is active (drafts)', () => {
    expect(menusToRevalidate({ scope: 'branch', branchIds: [A], status: 'draft' }, { scope: 'branch', branchIds: [B], status: 'inactive' })).toBeNull();
  });
  it('still refreshes when an active item is turned off or deleted', () => {
    expect(menusToRevalidate({ scope: 'branch', branchIds: [A], status: 'active' }, { scope: 'branch', branchIds: [A], status: 'inactive' })).toEqual({ branchIds: [A] });
    expect(menusToRevalidate({ scope: 'global', branchIds: [B], status: 'active' }, null)).toEqual({ branchIds: [B] });
  });
  it('merges several targets', () => {
    expect(mergeRevalidate([null, { branchIds: [A] }, { branchIds: [B, A] }])).toEqual({ branchIds: [A, B] });
    expect(mergeRevalidate([{ branchIds: [A] }, { all: true }])).toEqual({ all: true });
    expect(mergeRevalidate([null])).toBeNull();
  });
});

describe('who may publish (mirrors private.can_manage_promo)', () => {
  const global = { canGlobal: true, canBranch: false, userBranchIds: [] };
  const manager = { canGlobal: false, canBranch: true, userBranchIds: [A] };
  it('global managers may publish anything', () => {
    expect(scopeProblem({ scope: 'global', branchIds: [] }, global)).toBeNull();
    expect(scopeProblem({ scope: 'branch', branchIds: [B] }, global)).toBeNull();
  });
  it('branch managers may only publish branch content to their own branches', () => {
    expect(scopeProblem({ scope: 'branch', branchIds: [A] }, manager)).toBeNull();
    expect(scopeProblem({ scope: 'global', branchIds: [A] }, manager)).toMatch(/own branch/);
    expect(scopeProblem({ scope: 'branch', branchIds: [A, B] }, manager)).toMatch(/own branches/);
    expect(scopeProblem({ scope: 'branch', branchIds: [] }, manager)).toMatch(/at least one/);
  });
  it('refuses users with neither permission', () => {
    expect(scopeProblem({ scope: 'branch', branchIds: [A] }, { canGlobal: false, canBranch: false, userBranchIds: [A] })).toMatch(/role/);
  });
});
