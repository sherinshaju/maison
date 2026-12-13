'use client';

import type { UseFormRegister } from 'react-hook-form';
import { Check } from 'lucide-react';
import { Panel } from '@/components/admin/Display';
import type { ProductFormValues } from '../schemas';
import type { Option } from '../types';

type Props = { register: UseFormRegister<ProductFormValues>; dietaryLabels: Option[]; allergens: Option[] };

/** Dietary labels and allergens as checkbox chips. */
export function LabelsSection({ register, dietaryLabels, allergens }: Props) {
  return (
    <Panel title="Dietary labels and allergens">
      <div className="space-y-5">
        <ChipGroup legend="Dietary labels" hint="Shown as small icons on the menu." name="dietary_labels" options={dietaryLabels} register={register} />
        <ChipGroup legend="Allergens" hint="Guests see these when they open the product." name="allergens" options={allergens} register={register} />
      </div>
    </Panel>
  );
}

function ChipGroup({ legend, hint, name, options, register }: {
  legend: string; hint: string; name: 'dietary_labels' | 'allergens'; options: Option[]; register: UseFormRegister<ProductFormValues>;
}) {
  return (
    <fieldset>
      <legend className="text-[13px] font-medium">{legend}</legend>
      <p className="mb-2 text-[12px] text-muted">{hint}</p>
      {options.length ? (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label key={o.value} className="press relative inline-flex cursor-pointer">
              <input type="checkbox" value={o.value} aria-label={o.label} className="peer sr-only" {...register(name)} />
              <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[13px] font-medium transition-colors duration-[var(--dur-fast)] hover:border-gold/60 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-brand-contrast peer-focus-visible:ring-2 peer-focus-visible:ring-gold/50 [&>svg]:hidden peer-checked:[&>svg]:block">
                <Check className="size-3.5" aria-hidden />
                {o.label}
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted">None set up yet. A Super Admin can add them in Settings.</p>
      )}
    </fieldset>
  );
}
