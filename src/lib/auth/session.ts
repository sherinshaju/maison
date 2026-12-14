import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export type AdminBranch = { id: string; slug: string; name: string; status: 'active' | 'inactive' };

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: { key: string; name: string; scope: 'global' | 'branch' } | null;
  permissions: Set<string>;
  branches: AdminBranch[];
  isGlobal: boolean;
  /** Added with a temporary password: must choose their own before using the admin. */
  mustChangePassword: boolean;
};

/**
 * The signed-in admin, their role, permissions and branches — once per request.
 * Uses getClaims() (verified JWT), never getSession() (maison-supabase-security §5).
 */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  // Admin data is always per request; say so before Supabase reads the clock for token expiry.
  await connection();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;
  const userId = claims.sub;

  const [profileRes, { data: roleRow }] = await Promise.all([
    supabase.from('profiles').select('email, full_name, status, must_change_password').eq('user_id', userId).maybeSingle(),
    supabase.from('user_roles').select('roles(id, key, name, scope)').eq('user_id', userId).maybeSingle(),
  ]);

  // Before migration 0009 the flag column doesn't exist yet: fall back to the basic profile.
  let profile = profileRes.data as { email: string | null; full_name: string | null; status: string; must_change_password?: boolean } | null;
  if (profileRes.error?.code === '42703') {
    profile = (await supabase.from('profiles').select('email, full_name, status').eq('user_id', userId).maybeSingle()).data;
  }

  const role = (roleRow?.roles as unknown as { id: string; key: string; name: string; scope: 'global' | 'branch' } | null) ?? null;
  const active = profile?.status !== 'disabled';

  let permissions = new Set<string>();
  let branches: AdminBranch[] = [];
  if (role && active) {
    const [{ data: perms }, { data: branchRows }] = await Promise.all([
      supabase.from('role_permissions').select('permission_key').eq('role_id', role.id),
      // RLS returns all branches for global roles and only assigned ones for branch roles.
      supabase.from('branches').select('id, slug, status, display_order, branch_translations(locale, name)').order('display_order'),
    ]);
    permissions = new Set((perms ?? []).map((p) => p.permission_key as string));
    branches = (branchRows ?? []).map((b) => ({
      id: b.id as string,
      slug: b.slug as string,
      status: b.status as 'active' | 'inactive',
      name: ((b.branch_translations as { locale: string; name: string }[]) ?? []).find((t) => t.locale === 'en')?.name ?? (b.slug as string),
    }));
  }

  return {
    id: userId,
    email: (profile?.email as string) ?? (claims.email as string) ?? '',
    name: (profile?.full_name as string) || ((claims.email as string) ?? '').split('@')[0],
    role: active ? role : null,
    permissions,
    branches,
    isGlobal: role?.scope === 'global',
    mustChangePassword: Boolean(profile?.must_change_password),
  };
});

export function can(user: AdminUser | null, permission: string): boolean {
  return Boolean(user?.permissions.has(permission));
}
