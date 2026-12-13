'use client';

import { CalendarClock, MapPin, Megaphone, Pencil, Power, Trash2 } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { Button } from '@/components/ui/Button';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import { OFFER_TYPE_LABELS } from '../schemas';
import type { OfferRow } from '../types';
import { liveState, windowLabel } from '../utils/filter';
import { targetLabel, type BranchRef } from '../utils/promo';

type Props = {
  row: OfferRow;
  branches: BranchRef[];
  canEdit: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
};

const LIVE_LABEL = { active: 'Live', scheduled: 'Scheduled', expired: 'Expired', draft: 'Draft', inactive: 'Inactive' } as const;

export function OfferCard({ row, branches, canEdit, onEdit, onToggle, onDelete }: Props) {
  const state = liveState(row.status, row.start_at, row.end_at);
  const typeLabel = row.offer_type === 'custom' && row.custom_type_label ? row.custom_type_label : OFFER_TYPE_LABELS[row.offer_type];
  return (
    <li className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:flex-row sm:items-start">
      {row.media ? (
        <MediaThumb media={row.media} className="aspect-[4/3] w-full shrink-0 sm:w-32" sizes="(min-width: 640px) 128px, 100vw" />
      ) : (
        <div className="hidden size-32 shrink-0 place-items-center rounded-[var(--radius-control)] bg-gold-soft/50 text-brand sm:grid">
          <Megaphone className="size-7" aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={state} label={LIVE_LABEL[state]} />
          <span className="text-[12px] font-medium text-muted">{typeLabel}</span>
          <span className="text-[12px] text-muted">· Priority {row.display_priority}</span>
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
      </div>
      {canEdit ? (
        <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
          <Button variant="secondary" size="sm" onClick={onEdit} icon={<Pencil className="size-3.5" aria-hidden />}>Edit</Button>
          <Button variant="ghost" size="sm" onClick={onToggle} icon={<Power className="size-3.5" aria-hidden />}>
            {row.status === 'active' ? 'Turn off' : 'Turn on'}
          </Button>
          <Button variant="ghost" size="sm" className="text-danger" onClick={onDelete} icon={<Trash2 className="size-3.5" aria-hidden />}>Delete</Button>
        </div>
      ) : (
        <p className="text-[12px] text-muted sm:max-w-[140px]">Managed centrally. Ask a Menu Manager to change it.</p>
      )}
    </li>
  );
}
