'use server';

import { headers } from 'next/headers';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import type { AdminUser } from '@/lib/auth/session';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin } from '@/lib/cache/revalidate';
import { AppError } from '@/lib/errors';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { editUserSchema, inviteUserSchema, MANUAL_INVITE, matrixSchema, type EditUserForm, type InviteUserForm } from './schemas';
import type { MatrixChange } from './matrix';

type Supabase = Awaited<ReturnType<typeof createClient>>;


/** The role as stored (never trust the scope the browser sent). */
async function loadRole(supabase: Supabase, roleId: string) {
  const role = check(await supabase.from('roles').select('id, key, scope').eq('id', roleId).maybeSingle()) as { id: string; key: string; scope: 'global' | 'branch' } | null;
  if (!role) throw new AppError('VALIDATION', 'Choose a role from the list.', { fieldErrors: { roleId: 'Choose a role from the list' } });
  return role;
}

/** Branch roles need 1+ branches the caller can see; global roles keep none. */
function branchesFor(user: AdminUser, scope: 'global' | 'branch', ids: string[]): string[] {
  if (scope === 'global') return [];
  const unique = [...new Set(ids)];
  if (!unique.length) throw new AppError('VALIDATION', 'Choose at least one branch.', { fieldErrors: { branchIds: 'Choose at least one branch for this role' } });
  const known = new Set(user.branches.map((b) => b.id));
  if (!unique.every((id) => known.has(id))) throw new AppError('VALIDATION', 'Choose branches from the list.', { fieldErrors: { branchIds: 'Choose branches from the list' } });
  assertBranchAccess(user, unique);
  return unique;
}

/** Makes user_branches match `branchIds` (audit triggers record each add/remove). */
async function syncBranches(supabase: Supabase, userId: string, branchIds: string[]) {
  const current = (check(await supabase.from('user_branches').select('branch_id').eq('user_id', userId)) as { branch_id: string }[]).map((r) => r.branch_id);
  const remove = current.filter((id) => !branchIds.includes(id));
  const add = branchIds.filter((id) => !current.includes(id));
  if (remove.length) check(await supabase.from('user_branches').delete().eq('user_id', userId).in('branch_id', remove));
  if (add.length) check(await supabase.from('user_branches').insert(add.map((branch_id) => ({ user_id: userId, branch_id }))));
}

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

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get('origin');
  if (origin && /^https?:\/\/[^/\s]+$/.test(origin)) return origin;
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host || !/^[a-z0-9.:-]+$/i.test(host)) throw new AppError('UNEXPECTED');
  const proto = h.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  return `${proto}://${host}`;
}

/** Sends a Supabase invite email, then sets the role and branches (needs SUPABASE_SECRET_KEY). */
export async function inviteUser(input: InviteUserForm) {
  return runAction(async () => {
    const user = await requirePermission('users.manage');
    const data = await validate(inviteUserSchema, input);
    const admin = createAdminClient();
    if (!admin) throw new AppError('FORBIDDEN', MANUAL_INVITE);
    const supabase = await createClient();
    const role = await loadRole(supabase, data.roleId);
    const branchIds = branchesFor(user, role.scope, data.branchIds);

    const redirectTo = `${await siteOrigin()}/admin/auth/callback?next=/admin/reset-password`;
    const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo,
      data: data.fullName ? { full_name: data.fullName } : undefined,
    });
    if (error || !invited?.user) {
      const code = (error as { code?: string; status?: number } | null)?.code;
      if (code === 'email_exists' || (error as { status?: number } | null)?.status === 422) {
        throw new AppError('CONFLICT', 'Someone with this email already has an account. Find them in the list and change their role.', { fieldErrors: { email: 'This email already has an account' } });
      }
      throw new AppError('UNEXPECTED', 'The invite couldn’t be sent. Try again in a minute.', { cause: error });
    }

    // The profile row comes from the on_auth_user_created trigger. Role + branches are written with the
    // caller's session so RLS applies and the audit log records who gave the access.
    try {
      const userId = invited.user.id;
      if (data.fullName) check(await supabase.from('profiles').update({ full_name: data.fullName }).eq('user_id', userId));
      check(await supabase.from('user_roles').upsert({ user_id: userId, role_id: role.id }, { onConflict: 'user_id' }));
      await syncBranches(supabase, userId, branchIds);
    } catch (err) {
      throw new AppError('UNEXPECTED', 'The invite was sent, but the role couldn’t be saved. Find the person in the list and set their role.', { cause: err });
    }
    refreshAdmin();
    return { email: data.email };
  }, 'Invite sent.');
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
