'use client';

import { useMemo, useState } from 'react';
import { Pencil, Search, UserPlus, Users } from 'lucide-react';
import { EmptyState, StatusChip } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import type { PickerBranch } from '@/components/admin/BranchPicker';
import { Button } from '@/components/ui/Button';
import type { RoleRow, UserRow } from '../types';
import { EditUserDialog } from './EditUserDialog';
import { AddUserDialog } from './AddUserDialog';
import { TempPasswordDialog } from './TempPasswordDialog';

type Props = { users: UserRow[]; roles: RoleRow[]; branches: PickerBranch[]; currentUserId: string; canInvite: boolean };

/** Everyone with admin access: role, branches and whether they can sign in. */
export function UsersList({ users, roles, branches, currentUserId, canInvite }: Props) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<UserRow | null>(null);
  const roleById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles]);
  const branchName = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => !q || [u.email, u.name, roleById.get(u.roleId ?? '')?.name ?? 'no role'].some((v) => v.toLowerCase().includes(q)));
  }, [users, query, roleById]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search users</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search name, email or role" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <Button onClick={() => setAdding(true)} icon={<UserPlus className="size-4" aria-hidden />}>Add user</Button>
      </div>

      {shown.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          {shown.map((u) => {
            const role = roleById.get(u.roleId ?? '');
            const where = !role ? 'No access until a role is set'
              : role.scope === 'global' ? 'All branches'
              : u.branchIds.map((id) => branchName.get(id) ?? 'Hidden branch').join(', ') || 'No branches yet';
            const isSelf = u.id === currentUserId;
            return (
              <li key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {u.name || u.email}{isSelf ? <span className="ms-1.5 text-[13px] font-normal text-muted">(you)</span> : null}
                  </p>
                  {u.name ? <p className="truncate text-[13px] text-muted">{u.email}</p> : null}
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                    <span className={role ? 'inline-flex h-6 items-center rounded-full bg-gold-soft px-2.5 text-[12px] font-medium text-brand' : 'inline-flex h-6 items-center rounded-full bg-warning-bg px-2.5 text-[12px] font-medium text-warning'}>
                      {role?.name ?? 'No role'}
                    </span>
                    {u.status === 'disabled' ? <StatusChip status="inactive" label="Disabled" /> : null}
                    <span className="text-muted">{where}</span>
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setEditing(u)} icon={<Pencil className="size-4" aria-hidden />}
                  aria-label={`Edit ${u.name || u.email}`} className="self-start sm:self-center">Edit</Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={Users} title={users.length ? 'Nobody matches' : 'No users yet'}
          body={users.length ? 'Try another name, email or role.' : 'Add your team so they can manage menus.'} />
      )}

      {editing ? (
        <EditUserDialog key={editing.id} person={editing} isSelf={editing.id === currentUserId} roles={roles} branches={branches} onClose={() => setEditing(null)}
          onResetPassword={() => { setResetting(editing); setEditing(null); }} />
      ) : null}
      {resetting ? <TempPasswordDialog key={resetting.id} person={resetting} onClose={() => setResetting(null)} /> : null}
      {adding ? <AddUserDialog canInvite={canInvite} roles={roles} branches={branches} onClose={() => setAdding(false)} /> : null}
    </div>
  );
}
