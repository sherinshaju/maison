'use server';

import * as yup from 'yup';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { aedPrice } from '@/lib/validation';

const availabilitySchema = yup.object({
  branchId: yup.string().uuid().required(),
  productId: yup.string().uuid().required(),
  available: yup.boolean().required(),
});

/** Sold out / available for one branch (S2.5). Audit row written by trigger. */
export async function setAvailability(input: yup.InferType<typeof availabilitySchema>) {
  return runAction(async () => {
    const user = await requirePermission('availability.edit');
    const data = await validate(availabilitySchema, input);
    assertBranchAccess(user, data.branchId);
    const supabase = await createClient();
    const rows = check(await supabase.from('branch_products')
      .update({ is_available: data.available })
      .eq('branch_id', data.branchId).eq('product_id', data.productId).select('product_id'));
    if (!rows?.length) throw Object.assign(new Error('not assigned'), { code: 'PGRST116' });
    revalidateMenus({ branchIds: [data.branchId] });
    return { available: data.available };
  });
}

const priceSchema = yup.object({
  branchId: yup.string().uuid().required(),
  productIds: yup.array(yup.string().uuid().required()).min(1).max(500).required(),
  /** null = use the default price */
  price: aedPrice.nullable().defined(),
});

/** Sets (or clears, with null) the branch price for one or many products (spec §7, bulk actions). */
export async function setBranchPrice(input: { branchId: string; productIds: string[]; price: string | null }) {
  return runAction(async () => {
    const user = await requirePermission('pricing.edit_branch');
    const data = await validate(priceSchema, input);
    assertBranchAccess(user, data.branchId);
    const supabase = await createClient();
    check(await supabase.from('branch_products')
      .update({ custom_price: data.price })
      .eq('branch_id', data.branchId).in('product_id', data.productIds));
    revalidateMenus({ branchIds: [data.branchId] });
    return { count: data.productIds.length };
  }, input.price === null ? 'Default price restored.' : 'Branch price saved.');
}

const assignSchema = yup.object({
  branchIds: yup.array(yup.string().uuid().required()).min(1).required(),
  productIds: yup.array(yup.string().uuid().required()).min(1).max(500).required(),
  assigned: yup.boolean().required(),
});

/** Adds products to / removes them from branch menus. Never deletes override rows (prices are kept). */
export async function setAssignment(input: yup.InferType<typeof assignSchema>) {
  return runAction(async () => {
    const user = await requirePermission('products.manage');
    const data = await validate(assignSchema, input);
    assertBranchAccess(user, data.branchIds);
    const supabase = await createClient();
    const rows = data.branchIds.flatMap((branch_id) => data.productIds.map((product_id) => ({ branch_id, product_id, is_assigned: data.assigned })));
    check(await supabase.from('branch_products').upsert(rows, { onConflict: 'branch_id,product_id' }));
    revalidateMenus({ branchIds: data.branchIds });
    return { count: rows.length };
  }, input.assigned ? 'Added to branch menu.' : 'Removed from branch menu.');
}
