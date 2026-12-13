import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/components/ui/cn';

const control =
  'w-full rounded-[var(--radius-control)] border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted/70 ' +
  'transition-[border-color,box-shadow] duration-[var(--dur-fast)] focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25 ' +
  'aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:bg-surface-muted';

type FieldProps = { label: string; hint?: string; error?: string; children: (id: string, describedBy?: string) => ReactNode; className?: string; dir?: 'ltr' | 'rtl' };

/** Label + control + hint + error, wired for screen readers. */
export function Field({ label, hint, error, children, className, dir }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)} dir={dir}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink">{label}</label>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-error`} className="text-[12px] font-medium text-danger" role="alert">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={cn(control, 'h-11', className)} {...rest} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, rows = 3, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn(control, 'py-2.5 leading-relaxed', className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...rest }, ref) {
    return (
      <select ref={ref} aria-invalid={invalid || undefined}
        className={cn(control, 'h-11 appearance-none bg-[length:16px] bg-[position:right_12px_center] bg-no-repeat pe-9 rtl:bg-[position:left_12px_center]', className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235e6a63' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
        {...rest}>
        {children}
      </select>
    );
  },
);

export function Checkbox({ label, description, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] py-1.5">
      <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[var(--brand)]" {...rest} />
      <span>
        <span className="block text-[14px] font-medium">{label}</span>
        {description ? <span className="block text-[12px] text-muted">{description}</span> : null}
      </span>
    </label>
  );
}
