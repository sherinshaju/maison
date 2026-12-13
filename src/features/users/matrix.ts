// Roles × permissions matrix helpers (S5.4). Pure — tested in matrix.test.ts.
import type { Grants, PermissionRow } from './types';

export type MatrixChange = { roleId: string; permissionKey: string; granted: boolean };

/** What to add and remove to go from `initial` to `next`. Locked roles (Super Admin) are never changed. */
export function diffMatrix(initial: Grants, next: Grants, lockedRoleIds: string[] = []): MatrixChange[] {
  const changes: MatrixChange[] = [];
  const roleIds = [...new Set([...Object.keys(initial), ...Object.keys(next)])].filter((id) => !lockedRoleIds.includes(id)).sort();
  for (const roleId of roleIds) {
    const before = new Set(initial[roleId] ?? []);
    const after = new Set(next[roleId] ?? []);
    for (const key of [...after].sort()) if (!before.has(key)) changes.push({ roleId, permissionKey: key, granted: true });
    for (const key of [...before].sort()) if (!after.has(key)) changes.push({ roleId, permissionKey: key, granted: false });
  }
  return changes;
}

/** Turns one permission on or off for one role (returns a new object). */
export function toggleGrant(grants: Grants, roleId: string, key: string, on: boolean): Grants {
  const current = grants[roleId] ?? [];
  const next = on ? [...new Set([...current, key])] : current.filter((k) => k !== key);
  return { ...grants, [roleId]: next };
}

/** Permissions grouped by group_name, groups in order of their first permission. */
export function groupPermissions(perms: PermissionRow[]): { group: string; items: PermissionRow[] }[] {
  const sorted = [...perms].sort((a, b) => a.sort_order - b.sort_order || a.key.localeCompare(b.key));
  const groups = new Map<string, PermissionRow[]>();
  for (const p of sorted) groups.set(p.group_name, [...(groups.get(p.group_name) ?? []), p]);
  return [...groups.entries()].map(([group, items]) => ({ group, items }));
}

/** Plain summary for the save bar, e.g. "3 changes to 2 roles". */
export function changeSummary(changes: MatrixChange[]): string {
  if (!changes.length) return 'No unsaved changes';
  const roles = new Set(changes.map((c) => c.roleId)).size;
  return `${changes.length} unsaved change${changes.length > 1 ? 's' : ''} to ${roles} role${roles > 1 ? 's' : ''}`;
}
