'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Dialog } from '@/components/admin/Dialog';
import { Field, Select } from '@/components/admin/Field';
import { TranslationFields } from '@/components/admin/TranslationFields';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { MediaField } from '@/features/media/components/MediaPicker';
import type { MediaItem } from '@/features/media/types';
import { saveCategory } from '../actions';
import { categorySchema, type CategoryFormValues } from '../schemas';
import { parentOptions, toCategoryFormValues } from '../utils';
import type { CategoryItem } from '../types';
import { IconPicker } from './IconPicker';

type Props = { category: CategoryItem | null; categories: CategoryItem[]; onClose: () => void };

const TEXT_FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'description', label: 'Description', multiline: true, rows: 2 },
];

/** Add or edit a category: names, icon, optional image and parent, Active / Hidden. */
export function CategoryDialog({ category, categories, onClose }: Props) {
  const { register, handleSubmit, setValue, setError, control, formState: { errors } } = useForm<CategoryFormValues>({
    resolver: yupResolver(categorySchema),
    mode: 'onTouched',
    defaultValues: toCategoryFormValues(category),
  });
  const [image, setImage] = useState<MediaItem | null>(category?.image ?? null);
  const icon = useWatch({ control, name: 'icon' }) ?? '';
  const status = useWatch({ control, name: 'status' });
  const save = useAction(saveCategory, { setError, onSuccess: onClose });
  const parents = parentOptions(categories, category?.id ?? null);

  const submit = handleSubmit((values) => save.run({ id: category?.id ?? null, values }));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} size="lg" title={category ? `Edit ${category.name}` : 'Add category'}
      description="Changes show on every branch menu within seconds."
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button onClick={submit} loading={save.pending}>{category ? 'Save category' : 'Add category'}</Button>
        </>
      )}>
      <form onSubmit={submit} noValidate className="space-y-6">
        <TranslationFields register={register} errors={errors} fields={TEXT_FIELDS} />
        <IconPicker value={icon} onChange={(key) => setValue('icon', key, { shouldDirty: true })} />
        {errors.icon?.message ? <p className="text-[12px] font-medium text-danger" role="alert">{errors.icon.message}</p> : null}
        <div className="grid gap-5 md:grid-cols-2">
          <MediaField label="Image (optional)" type="image" value={image} hint="Shown on the category tile at the top of the menu."
            onChange={(m) => { setImage(m); setValue('image_media_id', m?.id ?? null, { shouldDirty: true }); }} />
          <div className="space-y-4">
            <Field label="Inside another category (optional)" error={errors.parent_id?.message}>
              {(id, d) => (
                <Select id={id} aria-describedby={d} invalid={Boolean(errors.parent_id)} {...register('parent_id', { setValueAs: (v: string | null) => v || null })}>
                  <option value="">None — a main category</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              )}
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Status</legend>
              <div className="grid grid-cols-2 gap-2">
                {([['active', 'Active', 'Shown on menus'], ['archived', 'Hidden', 'Kept, but not shown']] as const).map(([value, title, hint]) => (
                  <label key={value} className={cn('press flex min-h-11 cursor-pointer flex-col rounded-[var(--radius-control)] border px-3 py-2',
                    status === value ? 'border-brand bg-gold-soft/30' : 'border-line hover:border-gold/60')}>
                    <span className="flex items-center gap-2 text-[14px] font-medium">
                      <input type="radio" value={value} className="accent-[var(--brand)]" {...register('status')} />{title}
                    </span>
                    <span className="text-[12px] text-muted">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
