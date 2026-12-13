'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Info } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import { Field, Input, Select } from '@/components/admin/Field';
import { TranslationFields } from '@/components/admin/TranslationFields';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { MediaField } from '@/features/media/components/MediaPicker';
import type { MediaItem } from '@/features/media/types';
import { saveOffer } from '../actions';
import { OFFER_TYPE_LABELS, OFFER_TYPES, offerSchema, type OfferForm } from '../schemas';
import type { OfferRow, ProductOption, PromoAccess } from '../types';
import { offerFormDefaults, uploadFolder } from '../utils/formDefaults';
import type { BranchRef } from '../utils/promo';
import { ProductChecklist } from './ProductChecklist';
import { ScheduleFields } from './ScheduleFields';
import { ScopeFields } from './ScopeFields';

type Props = {
  row: OfferRow | null;
  onClose: () => void;
  branches: BranchRef[];
  products: ProductOption[];
  access: PromoAccess;
};

export function DisplayOnlyNote() {
  return (
    <p className="flex items-start gap-2 rounded-[var(--radius-control)] bg-gold-soft/50 px-3.5 py-2.5 text-[13px]">
      <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      Offers are shown as information. They don’t change menu prices.
    </p>
  );
}

/** Create / edit an offer (spec §8, S3.1). */
export function OfferFormDialog({ row, onClose, branches, products, access }: Props) {
  const [media, setMedia] = useState<MediaItem | null>(row?.media ?? null);
  const { register, handleSubmit, control, setValue, setError, formState: { errors } } = useForm<OfferForm>({
    resolver: yupResolver(offerSchema),
    defaultValues: offerFormDefaults(row, access),
    mode: 'onTouched',
  });
  const save = useAction(saveOffer, { setError, onSuccess: onClose });
  const [type, scope, branchIds, productIds] = useWatch({ control, name: ['offer_type', 'scope', 'branch_ids', 'product_ids'] });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={row ? 'Edit offer' : 'New offer'} size="lg"
      description="Guests see it on the branch menus you choose, inside its dates."
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button loading={save.pending} onClick={handleSubmit((v) => save.run(v))}>{row ? 'Save offer' : 'Create offer'}</Button>
        </>
      )}>
      <form className="space-y-7" onSubmit={(e) => e.preventDefault()} noValidate>
        <DisplayOnlyNote />
        <section className="space-y-4">
          <h3 className="text-[18px]">Offer</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" error={errors.offer_type?.message}>
              {(id, d) => (
                <Select id={id} aria-describedby={d} invalid={Boolean(errors.offer_type)} {...register('offer_type')}>
                  {OFFER_TYPES.map((t) => <option key={t} value={t}>{OFFER_TYPE_LABELS[t]}</option>)}
                </Select>
              )}
            </Field>
            {type === 'custom' ? (
              <Field label="Type name" error={errors.custom_type_label?.message} hint="Shown as the offer label, e.g. Happy hour.">
                {(id, d) => <Input id={id} aria-describedby={d} invalid={Boolean(errors.custom_type_label)} {...register('custom_type_label')} />}
              </Field>
            ) : null}
          </div>
          <TranslationFields register={register} errors={errors} fields={[
            { name: 'title', label: 'Title', required: true },
            { name: 'short_description', label: 'Short description', hint: 'One line shown on the offer card.' },
            { name: 'description', label: 'Full description', multiline: true },
            { name: 'terms', label: 'Terms', multiline: true, rows: 4, hint: 'Dates, branches, exclusions. Shown clearly to guests.' },
          ]} />
        </section>

        <section className="space-y-4">
          <h3 className="text-[18px]">Picture or video</h3>
          <MediaField label="Media (optional)" value={media} folder={uploadFolder(access)}
            hint={media?.media_type === 'video' ? 'Videos play muted. Add a poster image in the media library so the menu loads fast.' : 'A photo makes the offer easier to notice.'}
            onChange={(m) => { setMedia(m); setValue('media_id', m?.id ?? null, { shouldDirty: true }); }} />
        </section>

        <section className="space-y-4">
          <h3 className="text-[18px]">When</h3>
          <ScheduleFields start={register('start_at')} end={register('end_at')} status={register('status')}
            errors={{ start: errors.start_at?.message, end: errors.end_at?.message, status: errors.status?.message }} />
        </section>

        <section className="space-y-4">
          <h3 className="text-[18px]">Where</h3>
          <ScopeFields scope={scope} branchIds={branchIds} branches={branches} access={access} error={errors.branch_ids?.message}
            onChange={(next) => {
              setValue('scope', next.scope, { shouldDirty: true });
              setValue('branch_ids', next.branchIds, { shouldDirty: true, shouldValidate: Boolean(errors.branch_ids) });
            }} />
          <Field label="Display priority" error={errors.display_priority?.message} hint="Higher numbers show first when several offers are live." className="sm:max-w-[220px]">
            {(id, d) => <Input id={id} aria-describedby={d} type="number" inputMode="numeric" step={1} invalid={Boolean(errors.display_priority)}
              {...register('display_priority', { valueAsNumber: true })} />}
          </Field>
        </section>

        <section className="space-y-4">
          <h3 className="text-[18px]">Products</h3>
          <ProductChecklist products={products} value={productIds} error={errors.product_ids?.message}
            onChange={(ids) => setValue('product_ids', ids, { shouldDirty: true })} />
        </section>
      </form>
    </Dialog>
  );
}
