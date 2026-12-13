'use server';

import * as yup from 'yup';
import { AppError } from '@/lib/errors';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import type { AdminUser } from '@/lib/auth/session';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin, revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { offerSchema, PUBLISH_STATUSES, type OfferForm } from './schemas';
import { buildOfferPayload } from './utils/payload';
import { menusToRevalidate, scopeProblem, type PromoTarget, type RevalidateTarget } from './utils/promo';

const MANAGERS = ['offers.manage_global', 'offers.manage_branch'];
type Client = Awaited<ReturnType<typeof createClient>>;

function who(user: AdminUser) {
  return {
    canGlobal: user.permissions.has('offers.manage_global'),
    canBranch: user.permissions.has('offers.manage_branch'),
    userBranchIds: user.branches.map((b) => b.id),
  };
}

/** Server-side scope rule (plan D12); RLS enforces the same in the database. */
function assertCanManage(user: AdminUser, target: PromoTarget) {
  const problem = scopeProblem(target, who(user));
  if (problem) throw new AppError('FORBIDDEN', problem);
  if (target.scope === 'branch') assertBranchAccess(user, target.branchIds);
}

async function loadTarget(supabase: Client, id: string): Promise<PromoTarget> {
  const row = check(await supabase.from('offers').select('scope, status, offer_branches(branch_id)').eq('id', id).maybeSingle()) as
    { scope: PromoTarget['scope']; status: PromoTarget['status']; offer_branches: { branch_id: string }[] } | null;
  if (!row) throw new AppError('NOT_FOUND');
  return { scope: row.scope, status: row.status, branchIds: row.offer_branches.map((b) => b.branch_id) };
}

function applyRevalidate(target: RevalidateTarget) {
  if (target) revalidateMenus(target);
  else refreshAdmin();
}

/** Replaces join rows: removes those no longer wanted, adds the new ones. */
async function replaceLinks(supabase: Client, table: 'offer_branches' | 'offer_products', column: 'branch_id' | 'product_id', offerId: string, ids: string[]) {
  let del = supabase.from(table).delete().eq('offer_id', offerId);
  if (ids.length) del = del.not(column, 'in', `(${ids.join(',')})`);
  check(await del);
  if (ids.length) {
    check(await supabase.from(table).upsert(ids.map((v) => ({ offer_id: offerId, [column]: v })), { onConflict: `offer_id,${column}`, ignoreDuplicates: true }));
  }
}

/**
 * Creates or updates an offer (S3.1). Order matters for RLS: offer row → offer_branches →
 * offer_translations → offer_products. Offers are display-only and never change prices (D18).
 */
export async function saveOffer(input: OfferForm) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    const data = await validate(offerSchema, input);
    const payload = buildOfferPayload(data);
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
      const rows = check(await supabase.from('offers').update(payload.row).eq('id', data.id).select('id'));
      if (!rows?.length) throw new AppError('FORBIDDEN');
      id = data.id;
    } else {
      id = (check(await supabase.from('offers').insert(payload.row).select('id').single()) as { id: string }).id;
    }

    await replaceLinks(supabase, 'offer_branches', 'branch_id', id, payload.branchIds);
    check(await supabase.from('offer_translations').upsert(payload.translations.map((t) => ({ offer_id: id, ...t })), { onConflict: 'offer_id,locale' }));
    if (payload.dropArabic) check(await supabase.from('offer_translations').delete().eq('offer_id', id).eq('locale', 'ar'));
    await replaceLinks(supabase, 'offer_products', 'product_id', id, payload.productIds);

    applyRevalidate(menusToRevalidate(prev, next));
    return { id };
  }, input.id ? 'Offer saved.' : 'Offer created.');
}

const statusSchema = yup.object({
  id: yup.string().uuid().required(),
  status: yup.mixed<(typeof PUBLISH_STATUSES)[number]>().oneOf([...PUBLISH_STATUSES]).required(),
});

/** Activate / deactivate without opening the form. */
export async function setOfferStatus(input: yup.InferType<typeof statusSchema>) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    const data = await validate(statusSchema, input);
    const supabase = await createClient();
    const prev = await loadTarget(supabase, data.id);
    assertCanManage(user, prev);
    const rows = check(await supabase.from('offers').update({ status: data.status }).eq('id', data.id).select('id'));
    if (!rows?.length) throw new AppError('FORBIDDEN');
    applyRevalidate(menusToRevalidate(prev, { ...prev, status: data.status }));
    return { status: data.status };
  }, input.status === 'active' ? 'Offer is on.' : 'Offer turned off.');
}

/** Deletes an offer and its texts, branch and product links (cascade). */
export async function deleteOffer(id: string) {
  return runAction(async () => {
    const user = await requirePermission(MANAGERS);
    await validate(yup.object({ id: yup.string().uuid().required() }), { id });
    const supabase = await createClient();
    const prev = await loadTarget(supabase, id);
    assertCanManage(user, prev);
    const rows = check(await supabase.from('offers').delete().eq('id', id).select('id'));
    if (!rows?.length) throw new AppError('FORBIDDEN');
    applyRevalidate(menusToRevalidate(prev, null));
    return null;
  }, 'Offer deleted.');
}
