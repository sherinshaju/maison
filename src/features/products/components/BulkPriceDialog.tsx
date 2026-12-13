'use client';

import { useState } from 'react';
import { Dialog } from '@/components/admin/Dialog';
import { Field, Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { formatAED } from '@/lib/format/money';
import { parseBranchPrice } from '../utils';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchNames: string[];
  defaultPrice: string;
  onApply: (price: string) => void;
};

/** "Set price…" for the selected branches. */
export function BulkPriceDialog({ open, onOpenChange, branchNames, defaultPrice, onApply }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | undefined>();

  function apply() {
    const result = parseBranchPrice(text, null);
    if (result.kind !== 'set' || result.price === null) { setError('Enter a price like 22 or 22.50'); return; }
    onApply(result.price);
    setText('');
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="sm" title="Set branch price"
      description={`For ${branchNames.length === 1 ? branchNames[0] : `${branchNames.length} branches`}. The default price is ${formatAED(defaultPrice)}.`}
      footer={(
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={apply}>Set price</Button>
        </>
      )}>
      <form onSubmit={(e) => { e.preventDefault(); apply(); }}>
        <Field label="Branch price (AED)" error={error} hint={branchNames.join(', ')}>
          {(id, d) => (
            <Input id={id} aria-describedby={d} inputMode="decimal" dir="ltr" autoFocus value={text} invalid={Boolean(error)}
              onChange={(e) => { setText(e.target.value); setError(undefined); }} />
          )}
        </Field>
      </form>
    </Dialog>
  );
}
