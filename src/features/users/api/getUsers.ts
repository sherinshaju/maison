import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Grants, PermissionRow, RoleRow, UserRow, UsersData } from '../types';

type ProfileRow = {
  user_id: string; email: string | null; full_name: string | null; status: 'active' | 'disabled'; created_at: string;
  user_roles: { role_id: string } | { role_id: string }[] | null;
  user_branches: { branch_id: string }[] | null;
};

/** People, roles, permissions and role grants (profiles are readable with users.manage — RLS). */
export async function getUsersData(): Promise<UsersData> {
  const supabase = await createClient();
  const [profiles, roles, permissions, grants] = await Promise.all([
    supabase.from('profiles').select('user_id, email, full_name, status, created_at, user_roles(role_id), user_branches(branch_id)').order('email'),
    supabase.from('roles').select('id, key, name, scope, description, is_system'),
    supabase.from('permissions').select('key, label, group_name, sort_order').order('sort_order'),
    supabase.from('role_permissions').select('role_id, permission_key'),
  ]);
  for (const r of [profiles, roles, permissions, grants]) if (r.error) throw r.error;

  const users: UserRow[] = ((profiles.data ?? []) as unknown as ProfileRow[]).map((p) => {
    const role = Array.isArray(p.user_roles) ? p.user_roles[0] : p.user_roles;
    return {
      id: p.user_id,
      email: p.email ?? '',
      name: p.full_name ?? '',
      status: p.status,
      roleId: role?.role_id ?? null,
      branchIds: (p.user_branches ?? []).map((b) => b.branch_id),
      createdAt: p.created_at,
    };
  });

  const order = ['super_admin', 'menu_manager', 'branch_manager', 'staff'];
  const roleRows = ((roles.data ?? []) as RoleRow[]).sort((a, b) => {
    const ia = order.indexOf(a.key) === -1 ? 99 : order.indexOf(a.key);
    const ib = order.indexOf(b.key) === -1 ? 99 : order.indexOf(b.key);
    return ia - ib || a.name.localeCompare(b.name);
  });

  const grantMap: Grants = Object.fromEntries(roleRows.map((r) => [r.id, [] as string[]]));
  for (const g of (grants.data ?? []) as { role_id: string; permission_key: string }[]) (grantMap[g.role_id] ??= []).push(g.permission_key);

  return { users, roles: roleRows, permissions: (permissions.data ?? []) as PermissionRow[], grants: grantMap };
}
