'use client';

import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { Field, Input, Textarea } from './Field';

export type TranslationField = { name: string; label: string; multiline?: boolean; required?: boolean; hint?: string; rows?: number };

type Props<F extends FieldValues> = {
  register: UseFormRegister<F>;
  errors: FieldErrors<F>;
  fields: TranslationField[];
  /** Form keys are `${name}_en` / `${name}_ar`. */
};

function errorOf(errors: FieldErrors, key: string): string | undefined {
  const e = errors[key];
  return e && typeof e.message === 'string' ? e.message : undefined;
}

/**
 * English and Arabic side by side (stacked on phones). Arabic inputs are RTL and never
 * auto-translated (spec §16). English is required; missing Arabic only warns.
 */
export function TranslationFields<F extends FieldValues>({ register, errors, fields }: Props<F>) {
  return (
    <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
      <p className="text-[12px] font-medium text-muted md:col-start-1">English</p>
      <p className="hidden text-[12px] font-medium text-muted md:col-start-2 md:row-start-1 md:block" lang="ar" dir="rtl">العربية</p>
      {fields.map((f) => (
        <FieldPair key={f.name} field={f} register={register} errors={errors} />
      ))}
    </div>
  );
}

function FieldPair<F extends FieldValues>({ field, register, errors }: { field: TranslationField; register: UseFormRegister<F>; errors: FieldErrors<F> }) {
  const en = `${field.name}_en` as Path<F>;
  const ar = `${field.name}_ar` as Path<F>;
  const enError = errorOf(errors as FieldErrors, en);
  const arError = errorOf(errors as FieldErrors, ar);
  return (
    <>
      <Field label={`${field.label}${field.required ? '' : ' (optional)'}`} error={enError} hint={field.hint}>
        {(id, describedBy) =>
          field.multiline ? (
            <Textarea id={id} aria-describedby={describedBy} invalid={Boolean(enError)} rows={field.rows ?? 3} lang="en" dir="ltr" {...register(en)} />
          ) : (
            <Input id={id} aria-describedby={describedBy} invalid={Boolean(enError)} lang="en" dir="ltr" {...register(en)} />
          )
        }
      </Field>
      <Field label={`${field.label} — Arabic`} error={arError} dir="rtl">
        {(id, describedBy) =>
          field.multiline ? (
            <Textarea id={id} aria-describedby={describedBy} invalid={Boolean(arError)} rows={field.rows ?? 3} lang="ar" dir="rtl" className="font-[family-name:var(--font-body-arabic)]" {...register(ar)} />
          ) : (
            <Input id={id} aria-describedby={describedBy} invalid={Boolean(arError)} lang="ar" dir="rtl" className="font-[family-name:var(--font-body-arabic)]" {...register(ar)} />
          )
        }
      </Field>
    </>
  );
}
