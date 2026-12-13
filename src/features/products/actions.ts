'use server';

import * as yup from 'yup';
import { AppError } from '@/lib/errors';
import { requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin, revalidateMenus } from '@/lib/cache/revalidate';
import { toFils } from '@/lib/format/money';
import { createClient } from '@/lib/supabase/server';
import { setAssignment } from '@/features/branch-menu/actions';
import { branchIdsSchema, productSchema, type ProductFormValues } from './schemas';
import { branchDiff, buildProductPayload, conflictField } from './utils';

type Supabase = Awaited<ReturnType<typeof createClient>>;

const idSchema = yup.string().uuid().required();

async function assignedBranchIds(supabase: Supabase, productId: string): Promise<string[]> {
  const rows = check(await supabase.from('branch_products').select('branch_id').eq('product_id', productId).eq('is_assigned', true));
  return (rows ?? []).map((r) => r.branch_id as string);
}

/** Assigns the selected branches and unassigns the rest (prices and availability rows are kept). */
async function syncBranches(supabase: Supabase, productId: string, branchIds: string[]) {
  const { add, remove } = branchDiff(await assignedBranchIds(supabase, productId), branchIds);
  for (const [ids, assigned] of [[add, true], [remove, false]] as const) {
    if (!ids.length) continue;
    const res = await setAssignment({ branchIds: ids, productIds: [productId], assigned });
    if (!res.ok) throw new AppError(res.code, res.message);
  }
  return { added: add.length, removed: remove.length };
}

function conflictError(err: unknown): never {
  const field = conflictField(err as { code?: string; message?: string; details?: string });
  if (field === 'sku') throw new AppError('CONFLICT', 'Another product already uses this SKU.', { fieldErrors: { sku: 'Another product already uses this SKU' } });
  if (field === 'slug') throw new AppError('CONFLICT', 'Another product already uses this web address name.', { fieldErrors: { slug: 'Another product already uses this web address name' } });
  throw err;
}

/**
 * Creates or updates a product's shared details (spec §4). Never touches branch prices or
 * availability (spec §4.5). On create, `branchIds` are assigned once the product exists.
 */
export async function saveProduct(input: { id?: string | null; values: ProductFormValues; branchIds?: string[] }) {
  return runAction(async () => {
    const user = await requirePermission('products.manage');
    const values = await validate(productSchema, input.values);
    const id = input.id ? await validate(idSchema, input.id) : null;
    const branchIds = await validate(branchIdsSchema, input.branchIds ?? []);
    const payload = buildProductPayload(values);
    const supabase = await createClient();

    let productId: string;
    if (id) {
      const existing = check(await supabase.from('products').select('base_price').eq('id', id).maybeSingle());
      if (!existing) throw new AppError('NOT_FOUND');
      const { base_price, ...rest } = payload.product;
      const priceChanged = toFils(String(existing.base_price)) !== toFils(base_price);
      if (priceChanged && !user.permissions.has('pricing.edit_default')) {
        throw new AppError('FORBIDDEN', 'Your role can’t change default prices.', { fieldErrors: { base_price: 'Your role can’t change the default price' } });
      }
      const { error } = await supabase.from('products').update(priceChanged ? payload.product : rest).eq('id', id);
      if (error) conflictError(error);
      productId = id;
    } else {
      const { data, error } = await supabase.from('products').insert(payload.product).select('id').single();
      if (error) conflictError(error);
      productId = (data as { id: string }).id;
    }

    check(await supabase.from('product_translations').upsert(
      payload.translations.map((t) => ({ ...t, product_id: productId })), { onConflict: 'product_id,locale' }));
    if (payload.removeArabic) check(await supabase.from('product_translations').delete().eq('product_id', productId).eq('locale', 'ar'));

    check(await supabase.from('product_dietary_labels').delete().eq('product_id', productId));
    if (payload.dietaryLabels.length) {
      check(await supabase.from('product_dietary_labels').insert(payload.dietaryLabels.map((label_key) => ({ product_id: productId, label_key }))));
    }
    check(await supabase.from('product_allergens').delete().eq('product_id', productId));
    if (payload.allergens.length) {
      check(await supabase.from('product_allergens').insert(payload.allergens.map((allergen_key) => ({ product_id: productId, allergen_key }))));
    }
    check(await supabase.from('product_media').delete().eq('product_id', productId));
    if (payload.media.length) {
      check(await supabase.from('product_media').insert(payload.media.map((m) => ({ ...m, product_id: productId }))));
    }

    let warning: string | null = null;
    if (!id && branchIds.length) {
      try {
        await syncBranches(supabase, productId, branchIds);
      } catch (err) {
        warning = err instanceof AppError ? err.userMessage : 'The product was saved, but adding it to branch menus failed. Try again from the product page.';
      }
    }

    const assigned = await assignedBranchIds(supabase, productId);
    if (assigned.length) revalidateMenus({ branchIds: assigned });
    else refreshAdmin();
    return { id: productId, warning };
  }, input.id ? 'Product saved.' : 'Product created.');
}

/** Sets which branch menus carry the product (S2.3). */
export async function saveProductBranches(input: { productId: string; branchIds: string[] }) {
  return runAction(async () => {
    await requirePermission('products.manage');
    const productId = await validate(idSchema, input.productId);
    const branchIds = await validate(branchIdsSchema, input.branchIds);
    const supabase = await createClient();
    return syncBranches(supabase, productId, branchIds);
  }, 'Branch menus updated.');
}

/** Archives a product: it leaves every branch menu; branch prices and assignments are kept. */
export async function archiveProduct(id: string) {
  return runAction(async () => {
    await requirePermission('products.manage');
    const productId = await validate(idSchema, id);
    const supabase = await createClient();
    const rows = check(await supabase.from('products').update({ status: 'archived' }).eq('id', productId).select('id'));
    if (!rows?.length) throw new AppError('NOT_FOUND');
    const assigned = await assignedBranchIds(supabase, productId);
    if (assigned.length) revalidateMenus({ branchIds: assigned });
    else refreshAdmin();
    return null;
  }, 'Product archived.');
}
