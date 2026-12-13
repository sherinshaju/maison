'use server';

import { AppError } from '@/lib/errors';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { branchIdSchema, branchSchema, contactSchema, statusSchema, type BranchFormValues } from './schemas';
import { branchColumns, contactColumns, contactTranslations, pickContactFields, translationRows, uniqueViolationField } from './utils';
import type { BranchStatus } from './types';

const EDITORS = ['branches.manage', 'branches.edit_contact'];

/** Turns slug/code clashes into field errors the form can show. */
function rethrowUnique(err: unknown): never {
  const field = uniqueViolationField(err);
  if (field) {
    throw new AppError('CONFLICT', field === 'code' ? 'Another branch already uses this code.' : 'Another branch already uses this link.', {
      cause: err,
      fieldErrors: { [field]: field === 'code' ? 'Another branch uses this code' : 'Another branch uses this link' },
    });
  }
  throw err;
}

/** Add a branch (S2.7). The QR row comes from a DB trigger; audit rows from triggers too. */
export async function createBranch(input: BranchFormValues) {
  return runAction(async () => {
    await requirePermission('branches.manage');
    const data = await validate(branchSchema, input);
    const supabase = await createClient();
    const last = check(await supabase.from('branches').select('display_order').order('display_order', { ascending: false }).limit(1));
    const order = ((last?.[0]?.display_order as number | undefined) ?? 0) + 1;

    const { data: row, error } = await supabase.from('branches').insert({ ...branchColumns(data), display_order: order }).select('id').single();
    if (error) rethrowUnique(error);
    const id = (row as { id: string }).id;
    const tr = translationRows(id, data);
    check(await supabase.from('branch_translations').insert(tr.ar ? [tr.en, tr.ar] : [tr.en]));
    revalidateMenus({ all: true });
    return { id };
  }, 'Branch added.');
}

/** Contact-only update: phone, email, Maps/review links, address and opening hours. */
async function saveContact(id: string, values: Record<string, unknown>) {
  const validated = await validate(contactSchema, pickContactFields(values));
  const fields = pickContactFields(validated as Record<string, unknown>);
  const supabase = await createClient();

  const cols = contactColumns(fields);
  if (Object.keys(cols).length) {
    const rows = check(await supabase.from('branches').update(cols).eq('id', id).select('id'));
    if (!rows?.length) throw new AppError('NOT_FOUND');
  }
  const tr = contactTranslations(fields);
  if (Object.keys(tr.en).length) {
    check(await supabase.from('branch_translations').update(tr.en).eq('branch_id', id).eq('locale', 'en'));
  }
  if (Object.keys(tr.ar).length) {
    const rows = check(await supabase.from('branch_translations').update(tr.ar).eq('branch_id', id).eq('locale', 'ar').select('branch_id'));
    const hasArabic = Object.values(tr.ar).some((v) => v !== null);
    if (!rows?.length && hasArabic) {
      const msg = 'Ask a Super Admin to add the Arabic branch name first.';
      throw new AppError('VALIDATION', msg, { fieldErrors: { ...(tr.ar.address ? { address_ar: msg } : {}), ...(tr.ar.opening_hours ? { opening_hours_ar: msg } : {}) } });
    }
  }
  revalidateMenus({ branchIds: [id] });
  return { slugChanged: false };
}

async function saveFull(id: string, values: BranchFormValues) {
  const data = await validate(branchSchema, values);
  const supabase = await createClient();
  const before = check(await supabase.from('branches').select('slug, status').eq('id', id).maybeSingle()) as { slug: string; status: BranchStatus } | null;
  if (!before) throw new AppError('NOT_FOUND');

  const { data: rows, error } = await supabase.from('branches').update(branchColumns(data)).eq('id', id).select('id');
  if (error) rethrowUnique(error);
  if (!rows?.length) throw new AppError('NOT_FOUND');

  const tr = translationRows(id, data);
  check(await supabase.from('branch_translations').upsert(tr.en, { onConflict: 'branch_id,locale' }));
  if (tr.ar) check(await supabase.from('branch_translations').upsert(tr.ar, { onConflict: 'branch_id,locale' }));
  else check(await supabase.from('branch_translations').delete().eq('branch_id', id).eq('locale', 'ar'));

  const slugChanged = before.slug !== data.slug;
  // A new slug or status changes the branch directory and old-link redirects, so expire every menu.
  if (slugChanged || before.status !== data.status) revalidateMenus({ all: true });
  else revalidateMenus({ branchIds: [id] });
  return { slugChanged };
}

/**
 * Edit a branch. Users with branches.manage save every field; users with only
 * branches.edit_contact save contact fields for their own branches (the DB trigger enforces the same).
 */
export async function updateBranch(input: { id: string; values: Partial<BranchFormValues> }) {
  return runAction(async () => {
    const user = await requirePermission(EDITORS);
    const { id } = await validate(branchIdSchema, { id: input.id });
    assertBranchAccess(user, id);
    if (!user.permissions.has('branches.manage')) return saveContact(id, input.values ?? {});
    return saveFull(id, input.values as BranchFormValues);
  }, 'Branch saved.');
}

/** Partial contact update (Reviews & branch links). Only the keys sent are changed. */
export async function updateBranchContact(input: { id: string; values: Record<string, string | null | undefined> }) {
  return runAction(async () => {
    const user = await requirePermission(EDITORS);
    const { id } = await validate(branchIdSchema, { id: input.id });
    assertBranchAccess(user, id);
    return saveContact(id, input.values ?? {});
  }, 'Links saved.');
}

/** Activate / deactivate. Deactivating keeps products, prices and history; the menu shows "unavailable". */
export async function setBranchStatus(input: { id: string; status: BranchStatus }) {
  return runAction(async () => {
    await requirePermission('branches.manage');
    const data = await validate(statusSchema, input);
    const supabase = await createClient();
    const rows = check(await supabase.from('branches').update({ status: data.status }).eq('id', data.id).select('id'));
    if (!rows?.length) throw new AppError('NOT_FOUND');
    revalidateMenus({ all: true });
    return { status: data.status };
  }, input.status === 'active' ? 'Branch activated.' : 'Branch deactivated.');
}
