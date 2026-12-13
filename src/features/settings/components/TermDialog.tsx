'use client';

import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Dialog } from '@/components/admin/Dialog';
import { TranslationFields } from '@/components/admin/TranslationFields';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { iconFor, iconKeys } from '@/components/ui/icons';
import { saveTerm } from '../actions';
import type { Term } from '../api/getSettings';
import { termSchema, type TermForm } from '../schemas';

type Props = { kind: 'label' | 'allergen'; term: Term | null; onClose: () => void };

/** Add or rename a dietary label / allergen. English and Arabic side by side; labels also get an icon. */
export function TermDialog({ kind, term, onClose }: Props) {
  const noun = kind === 'label' ? 'dietary label' : 'allergen';
  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<TermForm>({
    resolver: yupResolver(termSchema),
    mode: 'onTouched',
    defaultValues: { kind, key: term?.key, name_en: term?.name_en ?? '', name_ar: term?.name_ar ?? '', icon: kind === 'label' ? term?.icon ?? 'leaf' : undefined },
  });
  const save = useAction(saveTerm, { setError, onSuccess: onClose });
  const submit = handleSubmit((v) => save.run(v));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={term ? `Edit ${term.name_en}` : `Add ${noun}`}
      description={term ? 'Changes show on every product that uses it.' : 'It becomes available to tick on products.'}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button loading={save.pending} onClick={submit}>{term ? 'Save' : 'Add'}</Button>
        </>
      )}>
      <form className="space-y-5" onSubmit={submit} noValidate>
        <TranslationFields register={register} errors={errors} fields={[{ name: 'name', label: 'Name', required: true }]} />
        {kind === 'label' ? (
          <Controller control={control} name="icon" render={({ field }) => (
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Icon</legend>
              <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-2">
                {iconKeys.map((key) => {
                  const Icon = iconFor(key);
                  const on = field.value === key;
                  return (
                    <button key={key} type="button" role="radio" aria-checked={on} aria-label={key.replace(/-/g, ' ')} onClick={() => field.onChange(key)}
                      className={cn('press grid size-11 place-items-center rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)]',
                        on ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface text-brand hover:border-gold/60')}>
                      <Icon className="size-5" aria-hidden />
                    </button>
                  );
                })}
              </div>
              {errors.icon?.message ? <p className="mt-1 text-[12px] font-medium text-danger" role="alert">{errors.icon.message}</p> : null}
            </fieldset>
          )} />
        ) : null}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
