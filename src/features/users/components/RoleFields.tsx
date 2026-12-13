'use client';

import { Info } from 'lucide-react';
import { BranchPicker, type PickerBranch } from '@/components/admin/BranchPicker';
import { Field, Select } from '@/components/admin/Field';
import type { RoleRow } from '../types';

type Props = {
  roles: RoleRow[];
  branches: PickerBranch[];
  roleId: string;
  onRoleChange: (role: RoleRow | undefined) => void;
  branchIds: string[];
  onBranchesChange: (ids: string[]) => void;
  roleError?: string;
  branchError?: string;
  /** When set, the role and branches can't be changed and this explains why. */
  lockedReason?: string;
};

/** Role select + branches (only for branch roles: Branch Manager, Staff). */
export function RoleFields({ roles, branches, roleId, onRoleChange, branchIds, onBranchesChange, roleError, branchError, lockedReason }: Props) {
  const role = roles.find((r) => r.id === roleId);
  return (
    <div className="space-y-4">
      <Field label="Role" error={roleError} hint={lockedReason ? undefined : role?.description ?? 'Decides what this person can see and change.'}>
        {(id, describedBy) => (
          <Select id={id} aria-describedby={describedBy} invalid={Boolean(roleError)} value={roleId} disabled={Boolean(lockedReason)}
            onChange={(e) => onRoleChange(roles.find((r) => r.id === e.target.value))}>
            <option value="" disabled>Choose a role</option>
            {roles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.scope === 'global' ? ' (all branches)' : ''}</option>)}
          </Select>
        )}
      </Field>
      {lockedReason ? (
        <p className="flex gap-2 rounded-[var(--radius-tile)] bg-surface-muted p-3 text-[13px] text-muted">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />{lockedReason}
        </p>
      ) : null}
      {role?.scope === 'branch' && !lockedReason ? (
        <div>
          <BranchPicker branches={branches} value={branchIds} onChange={onBranchesChange} allowAll label="Branches they work at" />
          {branchError ? <p className="mt-1 text-[12px] font-medium text-danger" role="alert">{branchError}</p> : null}
        </div>
      ) : role?.scope === 'global' ? (
        <p className="text-[13px] text-muted">{role.name} works across all branches, so there’s nothing to pick here.</p>
      ) : null}
    </div>
  );
}
