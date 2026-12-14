import 'server-only';
import { headers } from 'next/headers';
import { assertBranchAccess } from '@/lib/auth/guard';
import type { AdminUser } from '@/lib/auth/session';
import { check } from '@/lib/actions';
import { AppError } from '@/lib/errors';
import type { createClient } from '@/lib/supabase/server';

// Helpers shared by the Users server actions. Not a 'use server' file on purpose:
// nothing here may be callable from the browser.
export type Supabase = Awaited<ReturnType<typeof createClient>>;
export type StoredRole = { id: string; key: string; scope: 'global' | 'branch' };

/** The role as stored (never trust the scope the browser sent). */
export async function loadRole(supabase: Supabase, roleId: string): Promise<StoredRole> {
  const role = check(await supabase.from('roles').select('id, key, scope').eq('id', roleId).maybeSingle()) as StoredRole | null;
  if (!role) throw new AppError('VALIDATION', 'Choose a role from the list.', { fieldErrors: { roleId: 'Choose a role from the list' } });
  return role;
}

/** Branch roles need 1+ branches the caller can see; global roles keep none. */
export function branchesFor(user: AdminUser, scope: 'global' | 'branch', ids: string[]): string[] {
  if (scope === 'global') return [];
  const unique = [...new Set(ids)];
  if (!unique.length) throw new AppError('VALIDATION', 'Choose at least one branch.', { fieldErrors: { branchIds: 'Choose at least one branch for this role' } });
  const known = new Set(user.branches.map((b) => b.id));
  if (!unique.every((id) => known.has(id))) throw new AppError('VALIDATION', 'Choose branches from the list.', { fieldErrors: { branchIds: 'Choose branches from the list' } });
  assertBranchAccess(user, unique);
  return unique;
}

/** Makes user_branches match `branchIds` (audit triggers record each add/remove). */
export async function syncBranches(supabase: Supabase, userId: string, branchIds: string[]) {
  const current = (check(await supabase.from('user_branches').select('branch_id').eq('user_id', userId)) as { branch_id: string }[]).map((r) => r.branch_id);
  const remove = current.filter((id) => !branchIds.includes(id));
  const add = branchIds.filter((id) => !current.includes(id));
  if (remove.length) check(await supabase.from('user_branches').delete().eq('user_id', userId).in('branch_id', remove));
  if (add.length) check(await supabase.from('user_branches').insert(add.map((branch_id) => ({ user_id: userId, branch_id }))));
}

/**
 * Name, role, branches (and the first-sign-in flag) for a newly created account. Written with the
 * caller's session so RLS applies and the audit log records who gave the access.
 */
export async function assignAccess(supabase: Supabase, input: {
  userId: string; fullName: string; role: StoredRole; branchIds: string[]; mustChangePassword: boolean;
}) {
  const profile: Record<string, unknown> = {};
  if (input.fullName) profile.full_name = input.fullName;
  if (input.mustChangePassword) profile.must_change_password = true;
  if (Object.keys(profile).length) check(await supabase.from('profiles').update(profile).eq('user_id', input.userId));
  check(await supabase.from('user_roles').upsert({ user_id: input.userId, role_id: input.role.id }, { onConflict: 'user_id' }));
  await syncBranches(supabase, input.userId, input.branchIds);
}

/** The site origin for links in auth emails (validated, never taken blindly from the client). */
export async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_MENU_BASE_URL;
  if (configured && /^https?:\/\/[^/\s]+$/.test(configured)) return configured;
  const h = await headers();
  const origin = h.get('origin');
  if (origin && /^https?:\/\/[^/\s]+$/.test(origin)) return origin;
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host || !/^[a-z0-9.:-]+$/i.test(host)) throw new AppError('UNEXPECTED');
  const proto = h.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  return `${proto}://${host}`;
}

/** True when an Auth admin error means "this email already has an account". */
export function isEmailTaken(error: unknown): boolean {
  const e = error as { code?: string; status?: number; message?: string } | null;
  return e?.code === 'email_exists' || e?.code === 'user_already_exists' || e?.status === 422 || /already (been )?registered/i.test(e?.message ?? '');
}
