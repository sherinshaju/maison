'use server';

import * as yup from 'yup';
import { AppError } from '@/lib/errors';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import type { AdminUser } from '@/lib/auth/session';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin, revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { menusToRevalidate, mergeRevalidate, PUBLISH_STATUSES, scopeProblem, type PromoTarget, type RevalidateTarget } from '@/features/offers';
import { bannerSchema, moveSchema, type BannerForm } from './schemas';
import { buildBannerPayload } from './utils/payload';
import { nextDisplayOrder, planMove } from './utils/move';

const MANAGERS = ['banners.manage_global', 'banners.manage_branch'];
type Client = Awaited<ReturnType<typeof createClient>>;
type TargetRow = { id: string; start_at: string; display_order: number; scope: PromoTarget['scope']; status: PromoTarget['status']; banner_branches: { branch_id: string }[] };

const toTarget = (r: TargetRow): PromoTarget => ({ scope: r.scope, status: r.status, branchIds: r.banner_branches.map((b) => b.branch_id) });

/** Server-side scope rule (plan D12); RLS enforces the same in the database. */
function assertCanManage(user: AdminUser, target: PromoTarget, message?: string) {
  const problem = scopeProblem(target, {
    canGlobal: user.permissions.has('banners.manage_global'),
    canBranch: user.permissions.has('banners.manage_branch'),
    userBranchIds: user.branches.map((b) => b.id),
  });
  if (problem) throw new AppError('FORBIDDEN', message ?? problem);
  if (target.scope === 'branch') assertBranchAccess(user, target.branchIds);
}

async function loadAll(supabase: Client): Promise<TargetRow[]> {
  return (check(await supabase.from('banners').select('id, start_at, display_order, scope, status, banner_branches(branch_id)').limit(500)) ?? []) as unknown as TargetRow[];
}

async function loadTarget(supabase: Client, id: string): Promise<PromoTarget> {
  const row = check(await supabase.from('banners').select('id, start_at, display_order, scope, status, banner_branches(branch_id)').eq('id', id).maybeSingle()) as TargetRow | null;
  if (!row) throw new AppError('NOT_FOUND');
  return toTarget(row);
}

function applyRevalidate(target: RevalidateTarget) {
  if (target) revalidateMenus(target);
  else refreshAdmin();
}

/** Creates or updates a banner (S3.2). Order matters for RLS: banner → banner_branches → banner_translations. */
export async function saveBanner(input: BannerForm) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    const data = await validate(bannerSchema, input);
    const payload = buildBannerPayload(data);
    const next: PromoTarget = { scope: payload.row.scope, branchIds: payload.branchIds, status: payload.row.status };
    const supabase = await createClient();

    let prev: PromoTarget | null = null;
    if (data.id) {
      prev = await loadTarget(supabase, data.id);
      assertCanManage(user, prev);
    }
    assertCanManage(user, next);

    let id: string;
    if (data.id) {
      const rows = check(await supabase.from('banners').update(payload.row).eq('id', data.id).select('id'));
      if (!rows?.length) throw new AppError('FORBIDDEN');
      id = data.id;
    } else {
      const display_order = nextDisplayOrder(await loadAll(supabase));
      id = (check(await supabase.from('banners').insert({ ...payload.row, display_order }).select('id').single()) as { id: string }).id;
    }

    let del = supabase.from('banner_branches').delete().eq('banner_id', id);
    if (payload.branchIds.length) del = del.not('branch_id', 'in', `(${payload.branchIds.join(',')})`);
    check(await del);
    if (payload.branchIds.length) {
      check(await supabase.from('banner_branches').upsert(payload.branchIds.map((branch_id) => ({ banner_id: id, branch_id })),
        { onConflict: 'banner_id,branch_id', ignoreDuplicates: true }));
    }
    check(await supabase.from('banner_translations').upsert(payload.translations.map((t) => ({ banner_id: id, ...t })), { onConflict: 'banner_id,locale' }));
    if (payload.dropArabic) check(await supabase.from('banner_translations').delete().eq('banner_id', id).eq('locale', 'ar'));

    applyRevalidate(menusToRevalidate(prev, next));
    return { id };
  }, input.id ? 'Banner saved.' : 'Banner created.');
}

const statusSchema = yup.object({
  id: yup.string().uuid().required(),
  status: yup.mixed<(typeof PUBLISH_STATUSES)[number]>().oneOf([...PUBLISH_STATUSES]).required(),
});

export async function setBannerStatus(input: yup.InferType<typeof statusSchema>) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    const data = await validate(statusSchema, input);
    const supabase = await createClient();
    const prev = await loadTarget(supabase, data.id);
    assertCanManage(user, prev);
    const rows = check(await supabase.from('banners').update({ status: data.status }).eq('id', data.id).select('id'));
    if (!rows?.length) throw new AppError('FORBIDDEN');
    applyRevalidate(menusToRevalidate(prev, { ...prev, status: data.status }));
    return { status: data.status };
  }, input.status === 'active' ? 'Banner is on.' : 'Banner turned off.');
}

export async function deleteBanner(id: string) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    await validate(yup.object({ id: yup.string().uuid().required() }), { id });
    const supabase = await createClient();
    const prev = await loadTarget(supabase, id);
    assertCanManage(user, prev);
    const rows = check(await supabase.from('banners').delete().eq('id', id).select('id'));
    if (!rows?.length) throw new AppError('FORBIDDEN');
    applyRevalidate(menusToRevalidate(prev, null));
    return null;
  }, 'Banner deleted.');
}

/** Moves a banner one place up or down (saves display_order). */
export async function moveBanner(input: yup.InferType<typeof moveSchema>) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    const data = await validate(moveSchema, input);
    const supabase = await createClient();
    const all = await loadAll(supabase);
    const updates = planMove(all, data.id, data.direction);
    if (!updates.length) return { moved: false };
    const byId = new Map(all.map((b) => [b.id, b]));
    const targets = updates.map((u) => {
      const row = byId.get(u.id);
      if (!row) throw new AppError('NOT_FOUND');
      const target = toTarget(row);
      assertCanManage(user, target, 'This would move a banner you can’t edit. Ask a Menu Manager to change the order.');
      return target;
    });
    for (const u of updates) {
      const rows = check(await supabase.from('banners').update({ display_order: u.display_order }).eq('id', u.id).select('id'));
      if (!rows?.length) throw new AppError('FORBIDDEN');
    }
    applyRevalidate(mergeRevalidate(targets.map((t) => menusToRevalidate(null, t))));
    return { moved: true };
  }, 'Order saved.');
}
