'use client';

import { MapPin } from 'lucide-react';
import { cn } from '@/components/ui/cn';

export type PickerBranch = { id: string; name: string; status?: 'active' | 'inactive' };

type Props = {
  branches: PickerBranch[];
  value: string[];
  onChange: (ids: string[]) => void;
  allowAll?: boolean;
  /** When true and `value` is empty, "All branches" is selected (global content, plan D12). */
  allMeansEmpty?: boolean;
  disabled?: boolean;
  label?: string;
};

/** Clear branch selector: an "All branches" chip plus one chip per branch. */
export function BranchPicker({ branches, value, onChange, allowAll = true, allMeansEmpty = false, disabled, label = 'Branches' }: Props) {
  const allSelected = allMeansEmpty ? value.length === 0 : value.length === branches.length && branches.length > 0;
  const toggle = (id: string) => {
    // With "All branches" on, tapping one branch means "only this branch".
    if (allSelected) return onChange([id]);
    const base = value;
    onChange(base.includes(id) ? base.filter((v) => v !== id) : [...base, id]);
  };
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {allowAll ? (
          <Chip on={allSelected} onClick={() => onChange(allMeansEmpty ? [] : allSelected ? [] : branches.map((b) => b.id))}>
            All branches
          </Chip>
        ) : null}
        {branches.map((b) => (
          <Chip key={b.id} on={!allSelected && value.includes(b.id)} onClick={() => toggle(b.id)} muted={b.status === 'inactive'}>
            <MapPin className="size-3.5" aria-hidden />
            {b.name}
          </Chip>
        ))}
      </div>
      <p className="text-[12px] text-muted">
        {allSelected ? `Shows at all ${branches.length} branches.` : value.length ? `Shows at ${value.length} of ${branches.length} branches.` : 'No branches selected.'}
      </p>
    </fieldset>
  );
}

function Chip({ on, onClick, children, muted }: { on: boolean; onClick: () => void; children: React.ReactNode; muted?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'press inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-[var(--dur-fast)]',
        on ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface text-ink hover:border-gold/60',
        muted && !on && 'text-muted',
      )}
    >
      {children}
    </button>
  );
}
