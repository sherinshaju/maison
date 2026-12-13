'use client';

import { useMemo, useState } from 'react';
import { Megaphone, Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/Dialog';
import { EmptyState } from '@/components/admin/Display';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { deleteOffer, setOfferStatus } from '../actions';
import type { OfferRow, ProductOption, PromoAccess } from '../types';
import { filterPromos, liveState, type PromoFilters, type StatusFilter } from '../utils/filter';
import { affectedBranchNames, scopeProblem, type BranchRef } from '../utils/promo';
import { DisplayOnlyNote, OfferFormDialog } from './OfferFormDialog';
import { OfferCard } from './OfferCard';
import { PromoToolbar } from './PromoToolbar';

type Props = { offers: OfferRow[]; branches: BranchRef[]; products: ProductOption[]; access: PromoAccess };
type Pending = { kind: 'delete' | 'toggle'; row: OfferRow } | null;

/** Offers list with live status, filters and create/edit/turn off/delete (spec §8, S3.1). */
export function OffersBoard({ offers, branches, products, access }: Props) {
  const [filters, setFilters] = useState<PromoFilters>({ status: 'all', scope: 'all', query: '' });
  const [editing, setEditing] = useState<OfferRow | 'new' | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const close = () => setPending(null);
  const remove = useAction(deleteOffer, { onSuccess: close });
  const toggle = useAction(setOfferStatus, { onSuccess: close });

  const searchable = useMemo(() => offers.map((o) => ({ ...o, search: [o.en.title, o.ar?.title ?? '', o.custom_type_label ?? ''].join(' ') })), [offers]);
  const shown = useMemo(() => filterPromos(searchable, filters), [searchable, filters]);
  const counts = useMemo(() => {
    const c: Partial<Record<StatusFilter, number>> = { all: offers.length };
    for (const o of offers) { const s = liveState(o.status, o.start_at, o.end_at); c[s] = (c[s] ?? 0) + 1; }
    return c;
  }, [offers]);

  const canEdit = (row: OfferRow) => scopeProblem(row, access) === null;
  const names = pending ? affectedBranchNames(pending.row, branches) : [];
  const where = names.length > 3 ? `${names.length} branches (${names.join(', ')})` : names.join(', ') || 'no branches';
  const turningOff = pending?.row.status === 'active';

  return (
    <>
      <div className="mb-5"><DisplayOnlyNote /></div>
      <PromoToolbar filters={filters} onChange={setFilters} counts={counts} searchLabel="Search offers"
        actions={access.canGlobal || access.canBranch
          ? <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>New offer</Button> : null} />

      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((row) => (
            <OfferCard key={row.id} row={row} branches={branches} canEdit={canEdit(row)}
              onEdit={() => setEditing(row)}
              onToggle={() => setPending({ kind: 'toggle', row })}
              onDelete={() => setPending({ kind: 'delete', row })} />
          ))}
        </ul>
      ) : (
        <EmptyState icon={Megaphone} title={offers.length ? 'Nothing matches' : 'No offers yet'}
          body={offers.length ? 'Try another status, scope or search.' : 'Create an offer to show it on one, some or all branch menus.'}
          action={!offers.length ? <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>New offer</Button> : undefined} />
      )}

      {editing ? (
        <OfferFormDialog key={editing === 'new' ? 'new' : editing.id} row={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)} branches={branches} products={products} access={access} />
      ) : null}

      <ConfirmDialog open={pending?.kind === 'delete'} onOpenChange={(o) => !o && close()} title={`Delete “${pending?.row.en.title ?? ''}”?`}
        confirmLabel="Delete offer" loading={remove.pending} onConfirm={() => pending && remove.run(pending.row.id)}
        body={<>The offer is removed for good from {where}, with its texts and product links. This can’t be undone. To hide it for now, turn it off instead.</>} />
      <ConfirmDialog open={pending?.kind === 'toggle'} onOpenChange={(o) => !o && close()} tone={turningOff ? 'danger' : 'primary'}
        title={turningOff ? `Turn off “${pending?.row.en.title ?? ''}”?` : `Turn on “${pending?.row.en.title ?? ''}”?`}
        confirmLabel={turningOff ? 'Turn off' : 'Turn on'} loading={toggle.pending}
        onConfirm={() => pending && toggle.run({ id: pending.row.id, status: turningOff ? 'inactive' : 'active' })}
        body={turningOff
          ? <>It disappears from {where} within seconds. You can turn it back on later.</>
          : <>It shows on {where} during its dates.</>} />
    </>
  );
}
