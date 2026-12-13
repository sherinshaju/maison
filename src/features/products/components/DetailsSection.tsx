'use client';

import type { UseFormReturn } from 'react-hook-form';
import { Panel } from '@/components/admin/Display';
import { Checkbox, Field, Input, Select } from '@/components/admin/Field';
import { TranslationFields } from '@/components/admin/TranslationFields';
import type { ProductFormValues } from '../schemas';
import type { Option } from '../types';

type Props = {
  form: UseFormReturn<ProductFormValues>;
  categories: Option[];
  priceLocked: boolean;
  onSlugEdited: () => void;
};

const TEXT_FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'short_description', label: 'Short description', hint: 'One line shown under the name on the menu.' },
  { name: 'description', label: 'Description', multiline: true, rows: 4 },
];

/** Names, category, web address, SKU, default price, status, featured and tags. */
export function DetailsSection({ form, categories, priceLocked, onSlugEdited }: Props) {
  const { register, formState: { errors } } = form;
  return (
    <Panel title="Details">
      <div className="space-y-6">
        <TranslationFields register={register} errors={errors} fields={TEXT_FIELDS} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Category" error={errors.category_id?.message}>
            {(id, d) => (
              <Select id={id} aria-describedby={d} invalid={Boolean(errors.category_id)} {...register('category_id')}>
                <option value="">Choose a category</option>
                {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Web address name" error={errors.slug?.message}
            hint="Filled in from the English name. Lowercase letters, numbers and hyphens.">
            {(id, d) => (
              <Input id={id} aria-describedby={d} invalid={Boolean(errors.slug)} dir="ltr" autoCapitalize="none" spellCheck={false}
                {...register('slug', { onChange: onSlugEdited })} />
            )}
          </Field>
          <Field label="Default price (AED)" error={errors.base_price?.message}
            hint={priceLocked ? 'Your role can’t change the default price. Branch prices are set below.' : 'Branches without their own price use this.'}>
            {(id, d) => (
              <Input id={id} aria-describedby={d} invalid={Boolean(errors.base_price)} inputMode="decimal" dir="ltr"
                readOnly={priceLocked} aria-readonly={priceLocked || undefined}
                className={priceLocked ? 'cursor-not-allowed bg-surface-muted text-muted' : undefined} {...register('base_price')} />
            )}
          </Field>
          <Field label="SKU (optional)" error={errors.sku?.message} hint="Your internal item code, if you use one.">
            {(id, d) => <Input id={id} aria-describedby={d} invalid={Boolean(errors.sku)} dir="ltr" {...register('sku')} />}
          </Field>
          <Field label="Status" error={errors.status?.message}
            hint="Drafts and archived products never appear on menus.">
            {(id, d) => (
              <Select id={id} aria-describedby={d} {...register('status')}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </Select>
            )}
          </Field>
          <Field label="Tags (optional)" error={errors.tags?.message} hint="Comma separated, e.g. coffee, seasonal">
            {(id, d) => <Input id={id} aria-describedby={d} invalid={Boolean(errors.tags)} {...register('tags')} />}
          </Field>
        </div>
        <Checkbox label="Featured" description="Highlights the product on branch menus." {...register('is_featured')} />
      </div>
    </Panel>
  );
}
