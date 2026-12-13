'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { toast } from 'sonner';
import { BranchPicker, type PickerBranch } from '@/components/admin/BranchPicker';
import { Panel } from '@/components/admin/Display';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { saveProduct } from '../actions';
import { productSchema, type ProductFormValues } from '../schemas';
import { autoSlug, mediaInputs, toFormValues } from '../utils';
import type { ProductDetail, ProductMediaEntry, ProductOptions } from '../types';
import { ArchiveProductButton } from './ArchiveProductButton';
import { DetailsSection } from './DetailsSection';
import { LabelsSection } from './LabelsSection';
import { MediaSection } from './MediaSection';

type Props = {
  product: ProductDetail | null;
  options: ProductOptions;
  branches: PickerBranch[];
  canEditDefaultPrice: boolean;
};

/** Create / edit a product's shared details (S2.1). Branch prices live in their own table below. */
export function ProductForm({ product, options, branches, canEditDefaultPrice }: Props) {
  const router = useRouter();
  const form = useForm<ProductFormValues>({
    resolver: yupResolver(productSchema),
    mode: 'onTouched',
    defaultValues: toFormValues(product, { categoryId: options.categories.find((c) => !c.muted)?.value }),
  });
  const { handleSubmit, setValue, setError, reset, getValues, control, formState: { errors, isDirty } } = form;
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const [media, setMedia] = useState<ProductMediaEntry[]>(product?.media ?? []);
  const [branchIds, setBranchIds] = useState<string[]>(() => branches.filter((b) => b.status !== 'inactive').map((b) => b.id));
  const nameEn = useWatch({ control, name: 'name_en' });

  useEffect(() => {
    if (!slugEdited) setValue('slug', autoSlug(nameEn ?? '', false, ''), { shouldDirty: true });
  }, [nameEn, slugEdited, setValue]);

  const save = useAction(saveProduct, {
    setError,
    onSuccess: (data) => {
      if (data.warning) toast.warning(data.warning);
      if (product) reset(getValues());
      else router.push(`/admin/products/${data.id}`);
    },
  });

  function changeMedia(list: ProductMediaEntry[]) {
    setMedia(list);
    setValue('media', mediaInputs(list), { shouldDirty: true, shouldValidate: true });
  }

  const submit = handleSubmit((values) => save.run({ id: product?.id ?? null, values, branchIds: product ? undefined : branchIds }));

  return (
    <form onSubmit={submit} noValidate className="space-y-5 pb-24">
      <DetailsSection form={form} categories={options.categories} priceLocked={Boolean(product) && !canEditDefaultPrice}
        onSlugEdited={() => setSlugEdited(true)} />
      <LabelsSection register={form.register} dietaryLabels={options.dietaryLabels} allergens={options.allergens} />
      <MediaSection entries={media} onChange={changeMedia} error={errors.media?.message ?? errors.media?.root?.message} />
      {product ? null : (
        <Panel title="Branches">
          <BranchPicker branches={branches} value={branchIds} onChange={setBranchIds} label="Show this product at" />
          <p className="mt-3 text-[12px] text-muted">Each branch starts with the default price. You can set branch prices after saving.</p>
        </Panel>
      )}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-card)] sm:border">
        {product && product.status !== 'archived' ? <ArchiveProductButton id={product.id} name={product.en.name} /> : null}
        <p className="me-auto text-[12px] text-muted" aria-live="polite">{isDirty ? 'Unsaved changes' : product ? 'All changes saved' : ''}</p>
        <Button variant="secondary" onClick={() => router.push('/admin/products')} disabled={save.pending}>Back to products</Button>
        <Button type="submit" loading={save.pending}>{product ? 'Save changes' : 'Create product'}</Button>
      </div>
    </form>
  );
}
