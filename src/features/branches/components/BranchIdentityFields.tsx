'use client';

import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { TriangleAlert } from 'lucide-react';
import { Field, Input, Select } from '@/components/admin/Field';
import { cn } from '@/components/ui/cn';
import type { BranchFormValues } from '../schemas';

type Props = {
  register: UseFormRegister<BranchFormValues>;
  errors: FieldErrors<BranchFormValues>;
  isEdit: boolean;
  slugChanged: boolean;
  menuBase: string;
};

/** Link name (slug), short code and status — Super Admin only (branches.manage). */
export function BranchIdentityFields({ register, errors, isEdit, slugChanged, menuBase }: Props) {
  const host = menuBase.replace(/^https?:\/\//, '');
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <Field label="Menu link" error={errors.slug?.message} hint={`${host}/<link name> — lowercase letters, numbers and hyphens.`}>
          {(id, d) => <Input id={id} aria-describedby={d} dir="ltr" autoCapitalize="none" spellCheck={false} invalid={Boolean(errors.slug)} {...register('slug')} />}
        </Field>
        <Field label="Code" error={errors.code?.message} hint="2 to 8 letters or numbers.">
          {(id, d) => <Input id={id} aria-describedby={d} dir="ltr" autoCapitalize="characters" spellCheck={false} maxLength={8} className="uppercase" invalid={Boolean(errors.code)} {...register('code')} />}
        </Field>
        <Field label="Status" error={errors.status?.message}>
          {(id, d) => (
            <Select id={id} aria-describedby={d} {...register('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          )}
        </Field>
      </div>
      {isEdit ? (
        <p role={slugChanged ? 'alert' : undefined}
          className={cn('flex items-start gap-2 rounded-[var(--radius-control)] px-3 py-2.5 text-[13px]', slugChanged ? 'bg-warning-bg text-warning' : 'bg-surface-muted text-muted')}>
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Changing the link keeps the old link working, but print new QR codes when you can.
        </p>
      ) : null}
    </div>
  );
}
