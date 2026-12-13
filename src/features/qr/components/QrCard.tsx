'use client';

import { Download, ExternalLink } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { buttonClass } from '@/components/ui/Button';
import { formatDate } from '@/lib/format/date';
import type { QrItem } from '../types';
import { CopyLinkButton, RegenerateButton } from './QrClientControls';

const FORMATS = [
  { format: 'png', label: 'PNG', hint: 'for screens and documents' },
  { format: 'svg', label: 'SVG', hint: 'for designers and large prints' },
  { format: 'pdf', label: 'PDF', hint: 'A6 table card, ready to print' },
] as const;

/** One branch's QR: preview, permanent link, downloads, version and regenerate. Card id = slug for /admin/qr#slug. */
export function QrCard({ item, canRegenerate }: { item: QrItem; canRegenerate: boolean }) {
  return (
    <li id={item.slug} tabIndex={-1} className="scroll-mt-24 rounded-[var(--radius-card)] border border-line bg-surface outline-none focus-visible:ring-2 focus-visible:ring-gold/40">
      <div className="flex flex-col gap-4 p-4 sm:flex-row">
        <div className="mx-auto w-full max-w-[220px] shrink-0 overflow-hidden rounded-[var(--radius-tile)] border border-line bg-white p-1 sm:mx-0 sm:w-[180px] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          role="img" aria-label={`QR code for the ${item.name} menu`}
          // Generated on the server by the qrcode package from our own URL; contains no user HTML.
          dangerouslySetInnerHTML={{ __html: item.svg }} />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] leading-tight">{item.name}</h2>
            <StatusChip status={item.status} />
          </div>
          {item.status === 'inactive' ? (
            <p className="text-[13px] text-muted">This branch is inactive, so scanning shows a ‘menu unavailable’ page until it’s activated.</p>
          ) : null}
          <div>
            <p className="text-[12px] text-muted">Permanent menu link</p>
            <p className="break-all text-[14px] font-medium" dir="ltr">{item.url}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyLinkButton url={item.url} />
            <a href={`/${item.slug}`} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'sm', 'min-h-11')}>
              <ExternalLink className="size-3.5" aria-hidden />Preview menu
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-line px-4 py-3">
        <p className="mb-2 text-[13px] font-medium">Download</p>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <a key={f.format} href={`/api/admin/qr/${item.id}?format=${f.format}`} download title={`${f.label} — ${f.hint}`}
              className={buttonClass('secondary', 'sm', 'min-h-11')}>
              <Download className="size-3.5" aria-hidden />{f.label}<span className="sr-only">, {f.hint}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
        <p className="text-[13px] text-muted">
          Artwork version <span className="tabular font-medium text-ink">{item.version}</span>
          {item.generatedAt ? <> · made {formatDate(item.generatedAt)}</> : null}
        </p>
        {canRegenerate ? <RegenerateButton branchId={item.id} branchName={item.name} /> : null}
      </div>
      <p className="px-4 pb-3 text-[12px] text-muted">Regenerating makes fresh artwork only. The link never changes, so printed codes keep working.</p>
    </li>
  );
}
