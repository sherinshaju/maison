'use client';

import { useMemo, useState } from 'react';
import { MapPinned, Plus, Search } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/Dialog';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { setBranchStatus } from '../actions';
import type { BranchRecord } from '../types';
import { matchesBranch } from '../utils';
import { BranchCard } from './BranchCard';
import { BranchFormDialog } from './BranchFormDialog';

type Props = {
  branches: BranchRecord[];
  menuBase: string;
  canManage: boolean;
  canEditContact: boolean;
};

/** Branch list (S2.7): search, add, edit, activate/deactivate. */
export function BranchesScreen({ branches, menuBase, canManage, canEditContact }: Props) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<BranchRecord | 'new' | null>(null);
  const [toggling, setToggling] = useState<BranchRecord | null>(null);
  const status = useAction(setBranchStatus, { onSuccess: () => setToggling(null) });

  const list = useMemo(() => branches.filter((b) => matchesBranch(b, query)), [branches, query]);
  const active = branches.filter((b) => b.status === 'active').length;
  const canEdit = canManage || canEditContact;

  const addButton = canManage ? (
    <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>Add branch</Button>
  ) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search branches</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search by name, code or link" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="text-[13px] text-muted" aria-live="polite">{active} active · {branches.length - active} inactive</p>
          {addButton}
        </div>
      </div>

      {!branches.length ? (
        <EmptyState icon={MapPinned} title="No branches yet" body={canManage ? 'Add your first branch to give it a menu link and QR code.' : 'No branches are assigned to you yet. Ask a Super Admin.'} action={addButton} />
      ) : !list.length ? (
        <EmptyState icon={Search} title="No branches match your search" body="Try the branch name, its code or part of its link." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((b) => (
            <BranchCard key={b.id} branch={b} menuBase={menuBase} canEdit={canEdit} canManage={canManage}
              onEdit={() => setEditing(b)} onToggleStatus={() => setToggling(b)} />
          ))}
        </ul>
      )}

      {editing ? (
        <BranchFormDialog key={editing === 'new' ? 'new' : editing.id} branch={editing === 'new' ? null : editing}
          contactOnly={!canManage} menuBase={menuBase} onClose={() => setEditing(null)} />
      ) : null}

      <ConfirmDialog
        open={Boolean(toggling)}
        onOpenChange={(o) => { if (!o) setToggling(null); }}
        tone={toggling?.status === 'active' ? 'danger' : 'primary'}
        title={toggling?.status === 'active' ? 'Deactivate branch' : 'Activate branch'}
        confirmLabel={toggling?.status === 'active' ? 'Deactivate' : 'Activate'}
        loading={status.pending}
        body={toggling?.status === 'active'
          ? <>Deactivate {toggling.nameEn}? Its menu shows ‘unavailable’ to guests. Products, prices and history are kept.</>
          : <>Activate {toggling?.nameEn}? Its menu opens to guests straight away, with the products and prices it had before.</>}
        onConfirm={() => { if (toggling) void status.run({ id: toggling.id, status: toggling.status === 'active' ? 'inactive' : 'active' }); }}
      />
    </div>
  );
}
