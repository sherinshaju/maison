'use client';

import { BranchPicker } from '@/components/admin/BranchPicker';
import { cn } from '@/components/ui/cn';
import type { PromoAccess } from '../types';
import type { BranchRef, Scope } from '../utils/promo';

type Props = {
  scope: Scope;
  branchIds: string[];
  onChange: (next: { scope: Scope; branchIds: string[] }) => void;
  branches: BranchRef[];
  access: PromoAccess;
  error?: string;
};

/** Global (all or selected branches) vs branch only (plan D12). Branch-only users can't pick global. */
export function ScopeFields({ scope, branchIds, onChange, branches, access, error }: Props) {
  const own = access.canGlobal ? branches : branches.filter((b) => access.userBranchIds.includes(b.id));
  const options: { value: Scope; label: string; body: string }[] = [
    { value: 'global', label: 'Global', body: 'All branches, or the branches you pick.' },
    { value: 'branch', label: 'Branch only', body: 'Only the branches you pick.' },
  ];
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium">Scope</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((o) => {
            const disabled = o.value === 'global' && !access.canGlobal;
            return (
              <label key={o.value}
                className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border px-3.5 py-2.5',
                  scope === o.value ? 'border-brand bg-gold-soft/40' : 'border-line', disabled && 'cursor-not-allowed opacity-50')}>
                <input type="radio" name="scope" value={o.value} checked={scope === o.value} disabled={disabled}
                  className="mt-1 accent-[var(--brand)]"
                  onChange={() => onChange({ scope: o.value, branchIds })} />
                <span>
                  <span className="block text-[14px] font-medium">{o.label}</span>
                  <span className="block text-[12px] text-muted">{disabled ? 'Your role can publish to your own branch only.' : o.body}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <BranchPicker
        branches={own}
        value={branchIds}
        onChange={(ids) => onChange({ scope, branchIds: ids })}
        allowAll={scope === 'global'}
        allMeansEmpty={scope === 'global'}
        label={scope === 'global' ? 'Show at' : 'Branches'}
      />
      {error ? <p className="text-[12px] font-medium text-danger" role="alert">{error}</p> : null}
    </div>
  );
}
