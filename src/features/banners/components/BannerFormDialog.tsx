'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { TriangleAlert } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import { Field, Input } from '@/components/admin/Field';
import { TranslationFields } from '@/components/admin/TranslationFields';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { MediaField } from '@/features/media/components/MediaPicker';
import { ScheduleFields, ScopeFields, uploadFolder, type BranchRef, type PromoAccess } from '@/features/offers';
import { saveBanner } from '../actions';
import { bannerSchema, type BannerForm } from '../schemas';
import type { BannerMedia, BannerRow } from '../types';
import { bannerFormDefaults } from '../utils/payload';
import { BannerPreview } from './BannerPreview';

type Props = { row: BannerRow | null; onClose: () => void; branches: BranchRef[]; access: PromoAccess };

/** Create / edit a banner (spec §9, S3.2). */
export function BannerFormDialog({ row, onClose, branches, access }: Props) {
  const [media, setMedia] = useState<BannerMedia | null>(row?.media ?? null);
  const { register, handleSubmit, control, setValue, setError, formState: { errors } } = useForm<BannerForm>({
    resolver: yupResolver(bannerSchema),
    defaultValues: bannerFormDefaults(row, access),
    mode: 'onTouched',
  });
  const save = useAction(saveBanner, { setError, onSuccess: onClose });
  const [scope, branchIds, headline, subline] = useWatch({ control, name: ['scope', 'branch_ids', 'headline_en', 'subline_en'] });
  const videoWithoutPoster = media?.media_type === 'video' && !media.poster_media_id;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={row ? 'Edit banner' : 'New banner'} size="lg"
      description="Banners show at the top of the branch menus you choose, inside their dates."
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button loading={save.pending} onClick={handleSubmit((v) => save.run(v))}>{row ? 'Save banner' : 'Create banner'}</Button>
        </>
      )}>
      <form className="space-y-7" onSubmit={(e) => e.preventDefault()} noValidate>
        <section className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
          <div className="space-y-2">
            <p className="text-[13px] font-medium">Preview</p>
            <BannerPreview media={media} headline={headline} subline={subline} />
            <p className="text-[12px] text-muted">Phones crop to this 16:9 frame. Keep key details near the middle.</p>
          </div>
          <div className="space-y-3">
            <MediaField label="Picture or video" value={media} folder={uploadFolder(access)}
              hint="Required. Wide images work best (at least 1600 × 900)."
              onChange={(m) => { setMedia(m); setValue('media_id', m?.id ?? null, { shouldDirty: true, shouldValidate: true }); }} />
            {errors.media_id?.message ? <p className="text-[12px] font-medium text-danger" role="alert">{errors.media_id.message}</p> : null}
            {videoWithoutPoster ? (
              <p className="flex items-start gap-2 rounded-[var(--radius-control)] bg-warning-bg px-3 py-2 text-[13px] text-warning">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                A poster image is recommended for videos. It shows while the video loads and when guests save data. Add one in the media library.
              </p>
            ) : null}
            <Field label="Link when tapped (optional)" error={errors.click_url?.message} hint="A full link starting with https://">
              {(id, d) => <Input id={id} aria-describedby={d} type="url" inputMode="url" placeholder="https://" invalid={Boolean(errors.click_url)} {...register('click_url')} />}
            </Field>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-[18px]">Text</h3>
          <TranslationFields register={register} errors={errors} fields={[
            { name: 'title', label: 'Name', required: true, hint: 'For your team, and read aloud to guests who use screen readers.' },
            { name: 'headline', label: 'Headline', hint: 'Shown over the picture. Leave empty if the artwork has its own text.' },
            { name: 'subline', label: 'Subline' },
            { name: 'cta_label', label: 'Button text', hint: 'Only used with a link, e.g. See the menu.' },
          ]} />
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
        </section>
      </form>
    </Dialog>
  );
}
