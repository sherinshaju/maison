'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field, Input, Select } from '@/components/admin/Field';

type Props = {
  start: UseFormRegisterReturn;
  end: UseFormRegisterReturn;
  status: UseFormRegisterReturn;
  errors: { start?: string; end?: string; status?: string };
};

/** Start / end in Dubai time and the publish status (offers and banners). */
export function ScheduleFields({ start, end, status, errors }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Starts (Dubai time)" error={errors.start}>
        {(id, d) => <Input id={id} aria-describedby={d} type="datetime-local" invalid={Boolean(errors.start)} {...start} />}
      </Field>
      <Field label="Ends (optional)" error={errors.end} hint="Leave empty to keep it running.">
        {(id, d) => <Input id={id} aria-describedby={d} type="datetime-local" invalid={Boolean(errors.end)} {...end} />}
      </Field>
      <Field label="Status" error={errors.status} hint="Only active items show, inside their dates.">
        {(id, d) => (
          <Select id={id} aria-describedby={d} invalid={Boolean(errors.status)} {...status}>
            <option value="draft">Draft (not shown)</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive (turned off)</option>
          </Select>
        )}
      </Field>
    </div>
  );
}
