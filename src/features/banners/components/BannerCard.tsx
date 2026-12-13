'use client';

import { ArrowDown, ArrowUp, CalendarClock, Link2, MapPin, Pencil, Power, Trash2, TriangleAlert } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { Button } from '@/components/ui/Button';
import { liveState, targetLabel, windowLabel, type BranchRef } from '@/features/offers';
import type { BannerRow } from '../types';
import { BannerPreview } from './BannerPreview';

type Props = {
  row: BannerRow;
  position: number;
  branches: BranchRef[];
  canEdit: boolean;
  move: { up: boolean; down: boolean; pending: boolean; onMove: (d: 'up' | 'down') => void } | null;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
};

const LIVE_LABEL = { active: 'Live', scheduled: 'Scheduled', expired: 'Expired', draft: 'Draft', inactive: 'Inactive' } as const;

export function BannerCard({ row, position, branches, canEdit, move, onEdit, onToggle, onDelete }: Props) {
  const state = liveState(row.status, row.start_at, row.end_at);
  const noPoster = row.media?.media_type === 'video' && !row.media.poster_media_id;
  return (
    <li className="grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 md:grid-cols-[280px_1fr_auto] md:items-start">
      <BannerPreview media={row.media} headline={row.en.headline} subline={row.en.subline} />
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tabular grid size-6 place-items-center rounded-full bg-surface-muted text-[12px] font-semibold" aria-label={`Position ${position}`}>{position}</span>
          <StatusChip status={state} label={LIVE_LABEL[state]} />
          {noPoster ? (
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-warning"><TriangleAlert className="size-3.5" aria-hidden />Video has no poster image</span>
          ) : null}
        </div>
        <h3 className="text-[18px] leading-snug">{row.en.title}</h3>
        {row.ar ? <p lang="ar" dir="rtl" className="text-start font-[family-name:var(--font-body-arabic)] text-[14px] text-muted">{row.ar.title}</p> : null}
        <p className="flex items-start gap-1.5 text-[13px] text-muted">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
          <span>{row.scope === 'branch' ? 'Branch only: ' : ''}{targetLabel(row, branches)}</span>
        </p>
        <p className="flex items-start gap-1.5 text-[13px] text-muted">
          <CalendarClock className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
          <span>{windowLabel(row.start_at, row.end_at)}</span>
        </p>
        {row.click_url ? (
          <p className="flex items-start gap-1.5 text-[13px] text-muted">
            <Link2 className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden /><span className="truncate">{row.click_url}</span>
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-stretch">
        {move ? (
          <div className="flex gap-1">
            <Button variant="secondary" size="icon" aria-label={`Move ${row.en.title} up`} disabled={!move.up || move.pending} onClick={() => move.onMove('up')}>
              <ArrowUp className="size-4" aria-hidden />
            </Button>
            <Button variant="secondary" size="icon" aria-label={`Move ${row.en.title} down`} disabled={!move.down || move.pending} onClick={() => move.onMove('down')}>
              <ArrowDown className="size-4" aria-hidden />
            </Button>
          </div>
        ) : null}
        {canEdit ? (
          <>
            <Button variant="secondary" size="sm" onClick={onEdit} icon={<Pencil className="size-3.5" aria-hidden />}>Edit</Button>
            <Button variant="ghost" size="sm" onClick={onToggle} icon={<Power className="size-3.5" aria-hidden />}>{row.status === 'active' ? 'Turn off' : 'Turn on'}</Button>
            <Button variant="ghost" size="sm" className="text-danger" onClick={onDelete} icon={<Trash2 className="size-3.5" aria-hidden />}>Delete</Button>
          </>
        ) : (
          <p className="text-[12px] text-muted md:max-w-[140px]">Managed centrally. Ask a Menu Manager to change it.</p>
        )}
      </div>
    </li>
  );
}
