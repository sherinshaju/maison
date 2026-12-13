import 'server-only';
import { AppError } from '@/lib/errors';
import { getAdminUser, type AdminUser } from './session';

/** For server actions: the user must hold `permission` (RLS enforces it again in the database). */
export async function requirePermission(permission: string | string[]): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) throw new AppError('UNAUTHENTICATED');
  if (!user.role) throw new AppError('FORBIDDEN');
  const list = Array.isArray(permission) ? permission : [permission];
  if (!list.some((p) => user.permissions.has(p))) throw new AppError('FORBIDDEN');
  return user;
}

export async function requireStaff(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) throw new AppError('UNAUTHENTICATED');
  if (!user.role) throw new AppError('FORBIDDEN');
  return user;
}

/** Branch-scoped users may only touch their own branches. */
export function assertBranchAccess(user: AdminUser, branchIds: string | string[]): void {
  if (user.isGlobal) return;
  const allowed = new Set(user.branches.map((b) => b.id));
  const ids = Array.isArray(branchIds) ? branchIds : [branchIds];
  if (!ids.every((id) => allowed.has(id))) throw new AppError('FORBIDDEN');
}
