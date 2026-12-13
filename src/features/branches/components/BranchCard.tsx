'use client';

import Link from 'next/link';
import { ExternalLink, MapPin, Pencil, Phone, Power, QrCode } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { Button, buttonClass } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import { publicMenuUrl } from '@/features/qr/utils';
import type { BranchRecord } from '../types';

type Props = {
  branch: BranchRecord;
  menuBase: string;
  canEdit: boolean;
  canManage: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
};

/** One branch: names, code, public link, status and phone, with edit and activate/deactivate. */
export function BranchCard({ branch: b, menuBase, canEdit, canManage, onEdit, onToggleStatus }: Props) {
  const url = publicMenuUrl(menuBase, b.slug);
  const inactive = b.status === 'inactive';
  return (
    <li className={cn('flex flex-col rounded-[var(--radius-card)] border border-line bg-surface', inactive && 'bg-surface-muted/40')}>
      <div className="flex gap-4 p-4">
        {b.image ? (
          <MediaThumb media={b.image} className="size-16 shrink-0" sizes="64px" />
        ) : (
          <span className="grid size-16 shrink-0 place-items-center rounded-[var(--radius-control)] bg-gold-soft text-brand"><MapPin className="size-6" aria-hidden /></span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-[20px] leading-tight">{b.nameEn}</h2>
            <StatusChip status={b.status} />
          </div>
          {b.nameAr ? <p lang="ar" dir="rtl" className="truncate text-start text-[14px] text-muted font-[family-name:var(--font-body-arabic)]">{b.nameAr}</p> : null}
          <p className="mt-1 text-[13px] text-muted">
            Code <span className="tabular font-medium text-ink">{b.code}</span>
          </p>
        </div>
      </div>

      <dl className="grid gap-1.5 border-t border-line px-4 py-3 text-[13px]">
        <div className="flex min-w-0 items-center gap-2">
          <dt className="sr-only">Menu link</dt>
          <ExternalLink className="size-4 shrink-0 text-gold" aria-hidden />
          <dd className="min-w-0 truncate">
            <a href={`/${b.slug}`} target="_blank" rel="noopener noreferrer" className="text-brand underline-offset-2 hover:underline">{url.replace(/^https?:\/\//, '')}</a>
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Phone</dt>
          <Phone className="size-4 shrink-0 text-gold" aria-hidden />
          <dd className={b.phone ? 'tabular' : 'text-muted'}>{b.phone ?? 'No phone number yet'}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-line px-4 py-3">
        {canEdit ? (
          <Button variant="secondary" size="sm" className="min-h-11" onClick={onEdit} icon={<Pencil className="size-3.5" aria-hidden />}>
            {canManage ? 'Edit' : 'Edit contact details'}
          </Button>
        ) : null}
        <Link href={`/admin/qr#${b.slug}`} className={buttonClass('ghost', 'sm', 'min-h-11')}>
          <QrCode className="size-3.5" aria-hidden />QR code
        </Link>
        {canManage ? (
          <Button variant="ghost" size="sm" className={cn('min-h-11 ms-auto', !inactive && 'text-danger')} onClick={onToggleStatus}
            icon={<Power className="size-3.5" aria-hidden />}>
            {inactive ? 'Activate' : 'Deactivate'}
          </Button>
        ) : null}
      </div>
    </li>
  );
}
