'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/admin/Field';
import { cn } from '@/components/ui/cn';
import { parsePriceInput } from '../utils';

type Props = {
  productName: string;
  defaultPrice: string;
  customPrice: string | null;
  disabled?: boolean;
  onSave: (price: string | null) => void;
  className?: string;
};

/**
 * Inline branch price. Enter or leaving the box saves; an empty box means "use the default price".
 * Remount with key={customPrice} to pick up saved values.
 */
export function PriceInput({ productName, defaultPrice, customPrice, disabled, onSave, className }: Props) {
  const [text, setText] = useState(customPrice ?? '');
  const [error, setError] = useState<string | null>(null);
  const committed = useRef<string | null>(null);

  function commit() {
    if (committed.current === text) return; // Enter then blur: save once
    const result = parsePriceInput(text, customPrice);
    if (result.status === 'invalid') {
      setError(result.message);
      toast.error(`${productName}: ${result.message}`);
      return;
    }
    setError(null);
    committed.current = text;
    if (result.status === 'reset') onSave(null);
    else if (result.status === 'set') onSave(result.price);
  }

  return (
    <div className={cn('relative', className)}>
      <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[12px] text-muted" aria-hidden>AED</span>
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        dir="ltr"
        value={text}
        placeholder={defaultPrice}
        disabled={disabled}
        invalid={Boolean(error)}
        aria-label={`Branch price for ${productName}. Leave empty to use the default price.`}
        title={error ?? 'Leave empty to use the default price'}
        className="tabular w-full ps-11 sm:w-32"
        onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') { setText(customPrice ?? ''); setError(null); }
        }}
      />
    </div>
  );
}
