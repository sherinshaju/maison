'use client';

import { useState } from 'react';
import { Input } from '@/components/admin/Field';
import { parseBranchPrice, trimPrice } from '../utils';

type Props = {
  value: string | null;
  defaultPrice: string;
  label: string;
  disabled?: boolean;
  onCommit: (price: string | null) => void;
};

/** Inline branch price: Enter or leaving the box saves, Escape undoes, empty = default price. */
export function PriceInput({ value, defaultPrice, label, disabled, onCommit }: Props) {
  const initial = value === null ? '' : trimPrice(value);
  const [text, setText] = useState(initial);
  const [invalid, setInvalid] = useState(false);

  function commit() {
    const result = parseBranchPrice(text, value);
    if (result.kind === 'invalid') { setInvalid(true); return; }
    setInvalid(false);
    if (result.kind === 'set') onCommit(result.price);
  }

  return (
    <div className="w-full max-w-[140px]">
      <Input aria-label={label} inputMode="decimal" dir="ltr" value={text} disabled={disabled} invalid={invalid}
        placeholder={trimPrice(defaultPrice)} className="tabular h-11"
        onChange={(e) => { setText(e.target.value); if (invalid) setInvalid(false); }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
          if (e.key === 'Escape') { setText(initial); setInvalid(false); }
        }} />
      {invalid ? <p className="mt-1 text-[11px] font-medium text-danger" role="alert">Enter a price like 22 or 22.50</p> : null}
    </div>
  );
}
