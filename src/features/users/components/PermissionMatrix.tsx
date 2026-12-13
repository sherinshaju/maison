'use client';

import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Table } from '@/components/admin/Display';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { saveRolePermissions } from '../actions';
import { changeSummary, diffMatrix, groupPermissions, toggleGrant } from '../matrix';
import type { Grants, PermissionRow, RoleRow } from '../types';

type Props = { roles: RoleRow[]; permissions: PermissionRow[]; grants: Grants };

/** Roles × permissions with checkboxes. Super Admin is fixed (RLS refuses changes) so nobody locks the platform. */
export function PermissionMatrix({ roles, permissions, grants }: Props) {
  const [draft, setDraft] = useState<Grants>(grants);
  const locked = useMemo(() => roles.filter((r) => r.key === 'super_admin').map((r) => r.id), [roles]);
  const groups = useMemo(() => groupPermissions(permissions), [permissions]);
  const changes = useMemo(() => diffMatrix(grants, draft, locked), [grants, draft, locked]);
  const save = useAction(saveRolePermissions);
  const has = (roleId: string, key: string) => (draft[roleId] ?? []).includes(key);
  const changed = (roleId: string, key: string) => changes.some((c) => c.roleId === roleId && c.permissionKey === key);

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 text-[13px] text-muted">
        <Lock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
        Super Admin always has every permission, so nobody can lock the platform. Changes apply the next time each person opens a page.
      </p>
      <Table>
        <thead>
          <tr>
            <th scope="col" className="min-w-[220px]">Permission</th>
            {roles.map((r) => (
              <th key={r.id} scope="col" className="min-w-[112px] !text-center">
                <span className="block text-[13px] font-semibold text-ink">{r.name}</span>
                <span className="block font-normal">{locked.includes(r.id) ? 'Fixed' : r.scope === 'global' ? 'All branches' : 'Own branches'}</span>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map(({ group, items }) => (
          <tbody key={group}>
            <tr className="!border-t-0">
              <th scope="colgroup" colSpan={roles.length + 1} className="!bg-bg !pt-4 !text-[13px] !font-semibold !text-ink">{group}</th>
            </tr>
            {items.map((p) => (
              <tr key={p.key}>
                <th scope="row" className="!bg-transparent !text-[14px] !font-normal !text-ink">{p.label}</th>
                {roles.map((r) => {
                  const isLocked = locked.includes(r.id);
                  const on = isLocked ? true : has(r.id, p.key);
                  return (
                    <td key={r.id} className={cn('text-center', changed(r.id, p.key) && 'bg-gold-soft/50')}>
                      <label className="inline-grid size-11 cursor-pointer place-items-center has-[:disabled]:cursor-not-allowed">
                        <span className="sr-only">{`${r.name}: ${p.label}`}</span>
                        <input type="checkbox" className="size-5 accent-[var(--brand)] disabled:opacity-60" checked={on} disabled={isLocked || save.pending}
                          onChange={(e) => setDraft((g) => toggleGrant(g, r.id, p.key, e.target.checked))} />
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </Table>
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-3 shadow-[var(--shadow-raised)] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] font-medium" aria-live="polite">{changeSummary(changes)}</p>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={!changes.length || save.pending} onClick={() => setDraft(grants)}>Undo changes</Button>
          <Button disabled={!changes.length} loading={save.pending} onClick={() => save.run({ changes })}>Save permissions</Button>
        </div>
      </div>
    </div>
  );
}
