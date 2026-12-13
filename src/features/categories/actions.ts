'use server';

import * as yup from 'yup';
import { AppError } from '@/lib/errors';
import { requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { categorySchema, reorderSchema, type CategoryFormValues } from './schemas';
import { buildCategoryPayload, createsCycle } from './utils';

const idSchema = yup.string().uuid().required();

/** Creates or updates a category and its EN/AR names (S2.2). Every menu is refreshed. */
export async function saveCategory(input: { id?: string | null; values: CategoryFormValues }) {
  return runAction(async () => {
    await requirePermission('categories.manage');
    const values = await validate(categorySchema, input.values);
    const id = input.id ? await validate(idSchema, input.id) : null;
    const payload = buildCategoryPayload(values);
    const supabase = await createClient();

    if (id && payload.category.parent_id) {
      const all = check(await supabase.from('categories').select('id, parent_id'));
      const nodes = (all ?? []).map((c) => ({ id: c.id as string, parentId: c.parent_id as string | null }));
      if (createsCycle(nodes, id, payload.category.parent_id)) {
        throw new AppError('VALIDATION', 'A category can’t sit inside itself or one of its own sub-categories.',
          { fieldErrors: { parent_id: 'Choose a different parent category' } });
      }
    }

    let categoryId: string;
    if (id) {
      const rows = check(await supabase.from('categories').update(payload.category).eq('id', id).select('id'));
      if (!rows?.length) throw new AppError('NOT_FOUND');
      categoryId = id;
    } else {
      // New categories go to the end of the menu.
      const last = check(await supabase.from('categories').select('display_order').order('display_order', { ascending: false }).limit(1));
      const display_order = ((last?.[0]?.display_order as number | undefined) ?? -1) + 1;
      const row = check(await supabase.from('categories').insert({ ...payload.category, display_order }).select('id').single());
      categoryId = (row as { id: string }).id;
    }

    check(await supabase.from('category_translations').upsert(
      payload.translations.map((t) => ({ ...t, category_id: categoryId })), { onConflict: 'category_id,locale' }));
    if (payload.removeArabic) check(await supabase.from('category_translations').delete().eq('category_id', categoryId).eq('locale', 'ar'));

    revalidateMenus({ all: true });
    return { id: categoryId };
  }, input.id ? 'Category saved.' : 'Category added.');
}

/** Saves the menu order of all categories at once (drag or keyboard reorder). */
export async function reorderCategories(input: { ids: string[] }) {
  return runAction(async () => {
    await requirePermission('categories.manage');
    const { ids } = await validate(reorderSchema, input);
    if (new Set(ids).size !== ids.length) throw new AppError('VALIDATION');
    const supabase = await createClient();
    const results = await Promise.all(ids.map((id, display_order) =>
      supabase.from('categories').update({ display_order }).eq('id', id)));
    for (const r of results) check(r);
    revalidateMenus({ all: true });
    return null;
  }, 'Order saved.');
}

/** Shows or hides a category on every menu without deleting it. */
export async function setCategoryStatus(input: { id: string; status: 'active' | 'archived' }) {
  return runAction(async () => {
    await requirePermission('categories.manage');
    const data = await validate(yup.object({ id: idSchema, status: yup.mixed<'active' | 'archived'>().oneOf(['active', 'archived']).required() }), input);
    const supabase = await createClient();
    const rows = check(await supabase.from('categories').update({ status: data.status }).eq('id', data.id).select('id'));
    if (!rows?.length) throw new AppError('NOT_FOUND');
    revalidateMenus({ all: true });
    return { status: data.status };
  }, input.status === 'active' ? 'Category shown on menus.' : 'Category hidden from menus.');
}

/** Deletes an empty category. Categories with products are refused (FK restrict) — hide them instead. */
export async function deleteCategory(id: string) {
  return runAction(async () => {
    await requirePermission('categories.manage');
    const categoryId = await validate(idSchema, id);
    const supabase = await createClient();
    const { data, error } = await supabase.from('categories').delete().eq('id', categoryId).select('id');
    if (error?.code === '23503') {
      throw new AppError('CONFLICT', 'This category still has products, so it can’t be deleted. Move them to another category first, or hide the category instead.');
    }
    check({ data, error });
    if (!data?.length) throw new AppError('NOT_FOUND');
    revalidateMenus({ all: true });
    return null;
  }, 'Category deleted.');
}
