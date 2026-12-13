'use client';

import { useEffect, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Dialog } from '@/components/admin/Dialog';
import { TranslationFields, type TranslationField } from '@/components/admin/TranslationFields';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { MediaField } from '@/features/media/components/MediaPicker';
import type { MediaItem } from '@/features/media/types';
import type { ActionResult } from '@/lib/errors';
import { slugify } from '@/lib/validation';
import { createBranch, updateBranch } from '../actions';
import { branchSchema, contactSchema, type BranchFormValues } from '../schemas';
import type { BranchRecord } from '../types';
import { branchToFormValues, emptyBranchValues, pickContactFields, suggestCode } from '../utils';
import { BranchContactFields } from './BranchContactFields';
import { BranchIdentityFields } from './BranchIdentityFields';

type Props = {
  /** null = add a new branch */
  branch: BranchRecord | null;
  contactOnly: boolean;
  menuBase: string;
  onClose: () => void;
};

const NAME_FIELDS: TranslationField[] = [{ name: 'name', label: 'Branch name', required: true }];
const PLACE_FIELDS: TranslationField[] = [
  { name: 'address', label: 'Address', multiline: true, rows: 2 },
  { name: 'opening_hours', label: 'Opening hours', multiline: true, rows: 2, hint: 'For example: Daily 7:00 am – 11:00 pm' },
];

/** Add or edit a branch (spec §6.1). Contact-only users see just the fields they may change. */
export function BranchFormDialog({ branch, contactOnly, menuBase, onClose }: Props) {
  const isEdit = Boolean(branch);
  const [image, setImage] = useState<MediaItem | null>(branch?.image ?? null);
  const form = useForm<BranchFormValues>({
    resolver: contactOnly ? (yupResolver(contactSchema) as unknown as Resolver<BranchFormValues>) : yupResolver(branchSchema),
    mode: 'onTouched',
    defaultValues: branch ? branchToFormValues(branch) : emptyBranchValues,
  });
  const { register, handleSubmit, setError, setValue, getFieldState, control, formState: { errors } } = form;

  const save = useAction(
    async (values: BranchFormValues): Promise<ActionResult<unknown>> =>
      branch
        ? updateBranch({ id: branch.id, values: contactOnly ? pickContactFields(values) : values })
        : createBranch(values),
    { setError, onSuccess: onClose },
  );

  // New branch: suggest the link name and code from the English name until the user edits them.
  const nameEn = useWatch({ control, name: 'name_en' });
  const slugValue = useWatch({ control, name: 'slug' });
  useEffect(() => {
    if (isEdit) return;
    if (!getFieldState('slug').isDirty) setValue('slug', slugify(nameEn ?? ''));
    if (!getFieldState('code').isDirty) setValue('code', suggestCode(nameEn ?? ''));
  }, [isEdit, nameEn, getFieldState, setValue]);

  const slugChanged = Boolean(branch) && slugValue !== branch?.slug;
  const title = !branch ? 'Add branch' : contactOnly ? `Contact details — ${branch.nameEn}` : `Edit ${branch.nameEn}`;

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !save.pending) onClose(); }} title={title} size="lg"
      description={contactOnly ? 'You can change the phone, email, Google links, address and opening hours.' : 'English is required. Arabic is shown when guests switch language.'}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button type="submit" form="branch-form" loading={save.pending}>{isEdit ? 'Save changes' : 'Add branch'}</Button>
        </>
      )}>
      <form id="branch-form" noValidate className="space-y-6" onSubmit={handleSubmit((v) => save.run(v))}>
        {!contactOnly ? (
          <section className="space-y-4" aria-label="Name and link">
            <TranslationFields register={register} errors={errors} fields={NAME_FIELDS} />
            <BranchIdentityFields register={register} errors={errors} isEdit={isEdit} slugChanged={slugChanged} menuBase={menuBase} />
          </section>
        ) : null}
        <section className="space-y-4" aria-label="Contact">
          <h3 className="text-[16px] font-semibold">Contact and links</h3>
          <BranchContactFields register={register} errors={errors} />
        </section>
        <section className="space-y-4" aria-label="Address and hours">
          <h3 className="text-[16px] font-semibold">Address and opening hours</h3>
          <TranslationFields register={register} errors={errors} fields={PLACE_FIELDS} />
        </section>
        {!contactOnly ? (
          <MediaField label="Branch image (optional)" type="image" value={image} hint="Shown in the branch list on the menu home page."
            onChange={(item) => { setImage(item); setValue('image_media_id', item?.id ?? null, { shouldDirty: true }); }} />
        ) : null}
      </form>
    </Dialog>
  );
}
