'use server';

import { requirePermission } from '@/lib/auth/guard';
import { runAction, validate } from '@/lib/actions';
import { refreshAdmin } from '@/lib/cache/revalidate';
import { AppError } from '@/lib/errors';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { addUserSchema, MANUAL_INVITE, tempPasswordSchema, type AddUserForm } from './schemas';
import { assignAccess, branchesFor, isEmailTaken, loadRole, siteOrigin } from './access';

const EMAIL_TAKEN = new AppError('CONFLICT', 'Someone with this email already has an account. Find them in the list and change their role.', {
  fieldErrors: { email: 'This email already has an account' },
});

/** Messages for the reasons `public.admin_create_user` (migration 0010) refuses. */
function createUserError(error: { code?: string; message?: string }): AppError {
  const reason = error.message ?? '';
  if (reason === 'email_exists') return EMAIL_TAKEN;
  if (reason === 'forbidden') return new AppError('FORBIDDEN', 'You can’t give that role. Ask a Super Admin.');
  if (reason === 'branch_required') return new AppError('VALIDATION', 'Choose at least one branch.', { fieldErrors: { branchIds: 'Choose at least one branch for this role' } });
  if (reason === 'invalid_branch') return new AppError('VALIDATION', 'Choose branches from the list.', { fieldErrors: { branchIds: 'Choose branches from the list' } });
  if (reason === 'invalid_role') return new AppError('VALIDATION', 'Choose a role from the list.', { fieldErrors: { roleId: 'Choose a role from the list' } });
  if (reason === 'weak_password') return new AppError('VALIDATION', 'Use a stronger password.', { fieldErrors: { password: 'Use at least 10 characters' } });
  if (reason === 'invalid_email') return new AppError('VALIDATION', 'Enter a full email address.', { fieldErrors: { email: 'Enter a full email address, e.g. name@msm.ae' } });
  // PGRST202 = function not found; 42703 = column missing (0009 not run).
  if (error.code === 'PGRST202' || error.code === '42703') {
    return new AppError('UNEXPECTED', 'The database needs an update before people can be added here: run migrations 0009 and 0010 in the Supabase SQL Editor, then try again.', { cause: error });
  }
  return new AppError('UNEXPECTED', 'The account couldn’t be created. Try again in a minute.', { cause: error });
}

/**
 * Adds a person (S5.4) with their role and branches.
 * - "password": created by `public.admin_create_user` in one database transaction, so it works without
 *   the Supabase secret key; they must choose their own password on first sign-in.
 * - "email": Supabase sends an invite link. Needs the secret key and email sending set up in Supabase.
 */
export async function addUser(input: AddUserForm) {
  return runAction(async () => {
    const user = await requirePermission('users.manage');
    const data = await validate(addUserSchema, input);
    const supabase = await createClient();
    const role = await loadRole(supabase, data.roleId);
    const branchIds = branchesFor(user, role.scope, data.branchIds);

    if (data.method === 'password') {
      const { error } = await supabase.rpc('admin_create_user', {
        p_email: data.email, p_password: data.password, p_full_name: data.fullName, p_role_id: role.id, p_branch_ids: branchIds,
      });
      if (error) throw createUserError(error);
      refreshAdmin();
      return { email: data.email, method: data.method };
    }

    const admin = createAdminClient();
    if (!admin) throw new AppError('FORBIDDEN', MANUAL_INVITE);
    const metadata = data.fullName ? { full_name: data.fullName } : undefined;
    const created = await admin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: `${await siteOrigin()}/admin/auth/callback?next=/admin/set-password`,
      data: metadata,
    });
    if (created.error || !created.data?.user) {
      if (isEmailTaken(created.error)) throw EMAIL_TAKEN;
      throw new AppError('UNEXPECTED', 'The invite couldn’t be sent. Check that email sending is set up in Supabase, or add them with a temporary password.', { cause: created.error });
    }
    const userId = created.data.user.id;
    try {
      await assignAccess(supabase, { userId, fullName: data.fullName, role, branchIds, mustChangePassword: true });
    } catch (err) {
      await admin.auth.admin.deleteUser(userId).catch(() => undefined);
      if (err instanceof AppError) throw err;
      throw new AppError('UNEXPECTED', 'Their access couldn’t be saved, so the invite was cancelled. Try again.', { cause: err });
    }
    refreshAdmin();
    return { email: data.email, method: data.method };
  });
}

/**
 * Gives someone a new temporary password (e.g. they forgot theirs) through `public.admin_set_temp_password`
 * (migration 0012): signs them out everywhere and makes them choose their own at next sign-in.
 */
export async function setTemporaryPassword(input: { userId: string; password: string }) {
  return runAction(async () => {
    const user = await requirePermission('users.manage');
    const data = await validate(tempPasswordSchema, input);
    if (data.userId === user.id) throw new AppError('FORBIDDEN', 'Change your own password from the sign-in page’s “Forgot your password?” link instead.');
    const supabase = await createClient();
    const { error } = await supabase.rpc('admin_set_temp_password', { p_user_id: data.userId, p_password: data.password });
    if (error) {
      const reason = error.message ?? '';
      if (reason === 'forbidden' || reason === 'self') throw new AppError('FORBIDDEN', 'You can’t reset this person’s password. Ask a Super Admin.');
      if (reason === 'not_found') throw new AppError('NOT_FOUND');
      if (reason === 'weak_password') throw new AppError('VALIDATION', 'Use a stronger password.', { fieldErrors: { password: 'Use at least 10 characters' } });
      if (error.code === 'PGRST202') {
        throw new AppError('UNEXPECTED', 'The database needs an update first: run migration 0012 in the Supabase SQL Editor, then try again.', { cause: error });
      }
      throw new AppError('UNEXPECTED', 'The password couldn’t be changed. Try again.', { cause: error });
    }
    refreshAdmin();
    return null;
  }, 'Temporary password set.');
}
