'use client';

import { useState } from 'react';
import { BranchPicker, type PickerBranch } from '@/components/admin/BranchPicker';
import { Panel } from '@/components/admin/Display';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { saveProductBranches } from '../actions';
import { branchDiff } from '../utils';

type Props = { productId: string; branches: PickerBranch[]; assignedIds: string[]; disabled?: boolean };

/**
 * Which branch menus carry the product (S2.3). Removing a branch keeps its price and
 * availability, so adding it back restores them. The parent remounts this with a new key
 * whenever the saved assignment changes.
 */
export function BranchAssignment({ productId, branches, assignedIds, disabled }: Props) {
  const [value, setValue] = useState(assignedIds);
  const save = useAction(saveProductBranches);
  const { add, remove } = branchDiff(assignedIds, value);
  const changed = add.length + remove.length > 0;

  return (
    <Panel title="Branch menus">
      <BranchPicker branches={branches} value={value} onChange={setValue} label="Show this product at" disabled={disabled || save.pending} />
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {changed ? (
          <p className="me-auto text-[12px] text-muted" aria-live="polite">
            {add.length ? `Adds ${add.length} branch${add.length > 1 ? 'es' : ''}. ` : ''}
            {remove.length ? `Removes ${remove.length} branch${remove.length > 1 ? 'es' : ''} (their prices are kept).` : ''}
          </p>
        ) : null}
        <Button variant="secondary" onClick={() => setValue(assignedIds)} disabled={!changed || save.pending}>Undo</Button>
        <Button onClick={() => save.run({ productId, branchIds: value })} disabled={!changed || disabled} loading={save.pending}>Update branch menus</Button>
      </div>
    </Panel>
  );
}
