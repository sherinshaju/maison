'use server';

import { requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin } from '@/lib/cache/revalidate';
import { AppError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { editUserSchema, matrixSchema, type EditUserForm } from './schemas';
import { branchesFor, loadRole, syncBranches } from './access';
import type { MatrixChange } from './matrix';

/** Role, branches, name and status for one person (S5.4). */
export async function updateUser(input: EditUserForm) {
  return runAction(async () => {
    const user = await requirePermission('users.manage');
    const data = await validate(editUserSchema, input);
    const supabase = await createClient();
    const target = check(await supabase.from('profiles').select('user_id, user_roles(role_id)').eq('user_id', data.userId).maybeSingle()) as
      { user_id: string; user_roles: { role_id: string } | { role_id: string }[] | null } | null;
    if (!target) throw new AppError('NOT_FOUND');
    const currentRole = (Array.isArray(target.user_roles) ? target.user_roles[0] : target.user_roles)?.role_id ?? null;

    if (data.userId === user.id) {
      // RLS blocks changing your own role; don't let anyone lock themselves out either.
      if (data.roleId !== currentRole) throw new AppError('FORBIDDEN', 'You can’t change your own role. Ask another Super Admin.');
      if (data.status === 'disabled') throw new AppError('FORBIDDEN', 'You can’t disable your own account.');
      check(await supabase.from('profiles').update({ full_name: data.fullName || null }).eq('user_id', data.userId));
      refreshAdmin();
      return null;
    }

    const role = await loadRole(supabase, data.roleId);
    const branchIds = branchesFor(user, role.scope, data.branchIds);
    check(await supabase.from('profiles').update({ full_name: data.fullName || null, status: data.status }).eq('user_id', data.userId));
    if (data.roleId !== currentRole) {
      check(await supabase.from('user_roles').upsert({ user_id: data.userId, role_id: role.id }, { onConflict: 'user_id' }));
    }
    await syncBranches(supabase, data.userId, branchIds);
    refreshAdmin();
    return null;
  }, 'User saved.');
}

/** Saves checkbox changes in the roles × permissions matrix. Super Admin is fixed (RLS refuses it too). */
export async function saveRolePermissions(input: { changes: MatrixChange[] }) {
  return runAction(async () => {
    await requirePermission('users.manage');
    const data = await validate(matrixSchema, input);
    const supabase = await createClient();
    const locked = check(await supabase.from('roles').select('id').eq('key', 'super_admin').maybeSingle()) as { id: string } | null;
    if (locked && data.changes.some((c) => c.roleId === locked.id)) {
      throw new AppError('FORBIDDEN', 'Super Admin permissions are fixed so nobody can lock the platform.');
    }
    const adds = data.changes.filter((c) => c.granted).map((c) => ({ role_id: c.roleId, permission_key: c.permissionKey }));
    if (adds.length) check(await supabase.from('role_permissions').upsert(adds, { onConflict: 'role_id,permission_key', ignoreDuplicates: true }));
    const removes = new Map<string, string[]>();
    for (const c of data.changes.filter((x) => !x.granted)) removes.set(c.roleId, [...(removes.get(c.roleId) ?? []), c.permissionKey]);
    for (const [roleId, keys] of removes) check(await supabase.from('role_permissions').delete().eq('role_id', roleId).in('permission_key', keys));
    refreshAdmin();
    return { count: data.changes.length };
  }, 'Permissions saved.');
}
