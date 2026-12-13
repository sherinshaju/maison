'use server';

import { requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { revalidateMenus } from '@/lib/cache/revalidate';
import { AppError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { keyFromName, type MenuSettingKey } from './keys';
import { menuSettingSchema, termSchema, type TermForm } from './schemas';

/** One menu display switch (S5.5). Every branch menu changes, so all menu caches are expired. */
export async function updateMenuSetting(input: { key: MenuSettingKey; value: boolean }) {
  return runAction(async () => {
    await requirePermission('settings.manage');
    const data = await validate(menuSettingSchema, input);
    const supabase = await createClient();
    const rows = check(await supabase.from('settings').update({ [data.key]: data.value }).eq('id', true).select('id'));
    if (!rows?.length) throw new AppError('NOT_FOUND', 'The settings row is missing. Run the database seed.');
    revalidateMenus({ all: true });
    return { key: data.key, value: data.value };
  }, 'Saved. Menus update within seconds.');
}

/** Creates or renames a dietary label / allergen. Keys never change (products reference them). */
export async function saveTerm(input: TermForm) {
  return runAction(async () => {
    await requirePermission('settings.manage');
    const data = await validate(termSchema, input);
    const supabase = await createClient();
    const table = data.kind === 'label' ? 'dietary_labels' : 'allergens';
    const fields: Record<string, string> = { name_en: data.name_en, name_ar: data.name_ar };
    if (data.kind === 'label' && data.icon) fields.icon = data.icon;

    if (data.key) {
      const rows = check(await supabase.from(table).update(fields).eq('key', data.key).select('key'));
      if (!rows?.length) throw new AppError('NOT_FOUND');
    } else {
      const key = keyFromName(data.name_en);
      if (!key) throw new AppError('VALIDATION', 'Some details need fixing.', { fieldErrors: { name_en: 'Use English letters in the name' } });
      const last = check(await supabase.from(table).select('display_order').order('display_order', { ascending: false }).limit(1)) as { display_order: number }[];
      const { error } = await supabase.from(table).insert({ key, ...fields, display_order: (last[0]?.display_order ?? 0) + 1 });
      if (error?.code === '23505') {
        throw new AppError('CONFLICT', 'That one already exists.', { fieldErrors: { name_en: `“${data.name_en}” already exists. Edit it instead.` } });
      }
      if (error) throw error;
    }
    revalidateMenus({ all: true });
    return null;
  }, savedMessage(input));
}

function savedMessage(input: TermForm): string {
  const what = input?.kind === 'label' ? 'Dietary label' : 'Allergen';
  return input?.key ? `${what} saved.` : `${what} added.`;
}
