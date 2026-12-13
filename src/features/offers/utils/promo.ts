// Pure rules shared by offers and banners (plan D12 scope, D13 ordering). No server or React imports.

export type Scope = 'global' | 'branch';
export type PublishStatus = 'draft' | 'active' | 'inactive';
export type PromoTarget = { scope: Scope; branchIds: string[]; status?: PublishStatus };
export type BranchRef = { id: string; name: string; status?: 'active' | 'inactive' };

/** Removes empty values and duplicates, keeping order. */
export function uniqueIds(ids: readonly string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

/** True when the content shows at every active branch (global with no branch rows). */
export function isUnrestricted(target: PromoTarget): boolean {
  return target.scope === 'global' && target.branchIds.length === 0;
}

/** Which branches show this content: 'all' or the listed ids (plan D12). */
export function resolveTargets(target: PromoTarget): 'all' | string[] {
  return isUnrestricted(target) ? 'all' : uniqueIds(target.branchIds);
}

/** "All branches" or the branch names, for lists and confirm dialogs. */
export function targetLabel(target: PromoTarget, branches: readonly BranchRef[]): string {
  const resolved = resolveTargets(target);
  if (resolved === 'all') return 'All branches';
  const names = resolved.map((id) => branches.find((b) => b.id === id)?.name ?? 'Unknown branch');
  return names.length ? names.join(', ') : 'No branches';
}

/** Names of the branches whose menus change, for confirm dialogs. */
export function affectedBranchNames(target: PromoTarget, branches: readonly BranchRef[]): string[] {
  const resolved = resolveTargets(target);
  if (resolved === 'all') return branches.filter((b) => b.status !== 'inactive').map((b) => b.name);
  return resolved.map((id) => branches.find((b) => b.id === id)?.name ?? 'Unknown branch');
}

export type RevalidateTarget = { all: true } | { branchIds: string[] } | null;

/**
 * Which public menus to refresh after a change. `prev` is the saved state before the change (null on
 * create), `next` the state after (null on delete). Includes previously targeted branches so content
 * disappears from branches that were removed. Null when neither state can appear on a menu (drafts).
 */
export function menusToRevalidate(prev: PromoTarget | null, next: PromoTarget | null): RevalidateTarget {
  const states = [prev, next].filter((t): t is PromoTarget => t !== null);
  const visible = states.filter((t) => t.status === undefined || t.status === 'active');
  if (!visible.length) return null;
  if (visible.some(isUnrestricted)) return { all: true };
  const ids = uniqueIds(visible.flatMap((t) => t.branchIds));
  return ids.length ? { branchIds: ids } : { all: true };
}

/** Combines several refresh targets (e.g. two banners swapped places). */
export function mergeRevalidate(list: readonly RevalidateTarget[]): RevalidateTarget {
  const real = list.filter((t): t is NonNullable<RevalidateTarget> => t !== null);
  if (!real.length) return null;
  if (real.some((t) => 'all' in t)) return { all: true };
  return { branchIds: uniqueIds(real.flatMap((t) => ('branchIds' in t ? t.branchIds : []))) };
}

export type ScopeCheck ={ canGlobal: boolean; canBranch: boolean; userBranchIds: readonly string[] };

/**
 * Who may save what (mirrors private.can_manage_promo in the database). Returns a user message
 * when refused, else null.
 */
export function scopeProblem(target: PromoTarget, who: ScopeCheck): string | null {
  if (who.canGlobal) return null;
  if (!who.canBranch) return 'Your role doesn’t allow this. Ask a Super Admin if you need access.';
  if (target.scope !== 'branch') return 'You can only publish to your own branch. Choose “Only selected branches”.';
  if (!target.branchIds.length) return 'Choose at least one branch.';
  const own = new Set(who.userBranchIds);
  if (!target.branchIds.every((id) => own.has(id))) return 'You can only publish to your own branches.';
  return null;
}

export type LiveState = 'active' | 'scheduled' | 'expired' | 'draft' | 'inactive';
