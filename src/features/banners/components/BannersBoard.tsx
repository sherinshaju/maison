'use client';

import { useMemo, useState } from 'react';
import { GalleryHorizontal, Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/Dialog';
import { EmptyState } from '@/components/admin/Display';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import {
  affectedBranchNames, filterPromos, liveState, PromoToolbar, scopeProblem,
  type BranchRef, type PromoAccess, type PromoFilters, type StatusFilter,
} from '@/features/offers';
import { deleteBanner, moveBanner, setBannerStatus } from '../actions';
import type { BannerRow } from '../types';
import { BannerCard } from './BannerCard';
import { BannerFormDialog } from './BannerFormDialog';

type Props = { banners: BannerRow[]; branches: BranchRef[]; access: PromoAccess };
type Pending = { kind: 'delete' | 'toggle'; row: BannerRow } | null;

/** Banners in display order with live status, filters, reorder and create/edit (spec §9, S3.2). */
export function BannersBoard({ banners, branches, access }: Props) {
  const [filters, setFilters] = useState<PromoFilters>({ status: 'all', scope: 'all', query: '' });
  const [editing, setEditing] = useState<BannerRow | 'new' | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const close = () => setPending(null);
  const remove = useAction(deleteBanner, { onSuccess: close });
  const toggle = useAction(setBannerStatus, { onSuccess: close });
  const move = useAction(moveBanner);

  const searchable = useMemo(() => banners.map((b) => ({
    ...b, search: [b.en.title, b.en.headline ?? '', b.ar?.title ?? '', b.ar?.headline ?? ''].join(' '),
  })), [banners]);
  const shown = useMemo(() => filterPromos(searchable, filters), [searchable, filters]);
  const counts = useMemo(() => {
    const c: Partial<Record<StatusFilter, number>> = { all: banners.length };
    for (const b of banners) { const s = liveState(b.status, b.start_at, b.end_at); c[s] = (c[s] ?? 0) + 1; }
    return c;
  }, [banners]);

  const unfiltered = filters.status === 'all' && filters.scope === 'all' && !filters.query.trim();
  const canEdit = (row: BannerRow) => scopeProblem(row, access) === null;
  const names = pending ? affectedBranchNames(pending.row, branches) : [];
  const where = names.length > 3 ? `${names.length} branches (${names.join(', ')})` : names.join(', ') || 'no branches';
  const turningOff = pending?.row.status === 'active';

  return (
    <>
      <PromoToolbar filters={filters} onChange={setFilters} counts={counts} searchLabel="Search banners"
        actions={access.canGlobal || access.canBranch
          ? <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>New banner</Button> : null} />
      {!unfiltered && banners.length > 1 ? <p className="mb-3 text-[13px] text-muted">Clear the filters and search to change the order.</p> : null}

      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((row) => {
            const index = banners.findIndex((b) => b.id === row.id);
            return (
              <BannerCard key={row.id} row={row} position={index + 1} branches={branches} canEdit={canEdit(row)}
                move={unfiltered && banners.length > 1 ? {
                  up: index > 0, down: index < banners.length - 1, pending: move.pending,
                  onMove: (direction) => void move.run({ id: row.id, direction }),
                } : null}
                onEdit={() => setEditing(row)}
                onToggle={() => setPending({ kind: 'toggle', row })}
                onDelete={() => setPending({ kind: 'delete', row })} />
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={GalleryHorizontal} title={banners.length ? 'Nothing matches' : 'No banners yet'}
          body={banners.length ? 'Try another status, scope or search.' : 'Add a banner to show artwork at the top of one, some or all branch menus.'}
          action={!banners.length ? <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>New banner</Button> : undefined} />
      )}

      {editing ? (
        <BannerFormDialog key={editing === 'new' ? 'new' : editing.id} row={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)} branches={branches} access={access} />
      ) : null}

      <ConfirmDialog open={pending?.kind === 'delete'} onOpenChange={(o) => !o && close()} title={`Delete “${pending?.row.en.title ?? ''}”?`}
        confirmLabel="Delete banner" loading={remove.pending} onConfirm={() => pending && remove.run(pending.row.id)}
        body={<>The banner is removed for good from {where}. The picture stays in the media library. This can’t be undone. To hide it for now, turn it off instead.</>} />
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
