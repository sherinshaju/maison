'use client';

import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Field, Input } from '@/components/admin/Field';
import type { BranchFormValues } from '../schemas';

type Props = { register: UseFormRegister<BranchFormValues>; errors: FieldErrors<BranchFormValues> };

/** Phone, email and Google links — the part Branch Managers may edit too. */
export function BranchContactFields({ register, errors }: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Phone (optional)" error={errors.phone?.message} hint="Shown on the menu with a call button.">
        {(id, d) => <Input id={id} aria-describedby={d} type="tel" inputMode="tel" autoComplete="off" dir="ltr" placeholder="+971 4 123 4567" invalid={Boolean(errors.phone)} {...register('phone')} />}
      </Field>
      <Field label="Email (optional)" error={errors.email?.message}>
        {(id, d) => <Input id={id} aria-describedby={d} type="email" inputMode="email" autoComplete="off" dir="ltr" invalid={Boolean(errors.email)} {...register('email')} />}
      </Field>
      <Field label="Google Maps link (optional)" error={errors.google_maps_url?.message} hint="Used for the Directions button.">
        {(id, d) => <Input id={id} aria-describedby={d} type="url" inputMode="url" dir="ltr" placeholder="https://maps.app.goo.gl/…" invalid={Boolean(errors.google_maps_url)} {...register('google_maps_url')} />}
      </Field>
      <Field label="Google review link (optional)" error={errors.google_review_url?.message} hint="Opens when guests tap “Review us on Google”.">
        {(id, d) => <Input id={id} aria-describedby={d} type="url" inputMode="url" dir="ltr" placeholder="https://g.page/r/…/review" invalid={Boolean(errors.google_review_url)} {...register('google_review_url')} />}
      </Field>
    </div>
  );
}
