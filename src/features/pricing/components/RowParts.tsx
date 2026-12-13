'use client';

import { StatusChip } from '@/components/admin/Display';
import { Switch } from '@/components/admin/Switch';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import { relativeFromNow } from '@/lib/format/date';
import { formatAED } from '@/lib/format/money';
import type { PricingApi } from '../hooks/usePricing';
import { PriceInput } from './PriceInput';

// Cells shared by the desktop table and the phone cards.

export type Perms = { canAssign: boolean; canPrice: boolean; canAvail: boolean };
export type RowProps = { row: BranchProductRow; api: PricingApi; perms: Perms; branchName: string };

export function Thumb({ row, className = 'size-11' }: { row: BranchProductRow; className?: string }) {
  if (!row.image) return <span className={`${className} shrink-0 rounded-[var(--radius-control)] bg-surface-muted`} aria-hidden />;
  return <MediaThumb media={{ storage_path: row.image.path, source_url: row.image.url, media_type: 'image', alt_en: '' }} className={`${className} shrink-0`} sizes="48px" />;
}

export function NameCell({ row }: { row: BranchProductRow }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-medium">{row.name}</p>
      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
        {row.status !== 'active' ? <StatusChip status={row.status} label={row.status === 'draft' ? 'Draft — not on menus' : undefined} /> : null}
        {row.nameAr ? <span lang="ar" dir="rtl" className="truncate text-[12px] text-muted font-[family-name:var(--font-body-arabic)]">{row.nameAr}</span> : null}
      </div>
    </div>
  );
}

export function AssignedSwitch({ row, api, perms, branchName }: RowProps) {
  if (!perms.canAssign) return <span className="text-[13px] text-muted">{row.isAssigned ? 'On menu' : 'Not on menu'}</span>;
  return (
    <Switch checked={row.isAssigned} label={`${row.name} on the ${branchName} menu`}
      onCheckedChange={(v) => void api.setAssigned([row.productId], v, v ? `${row.name} added to ${branchName}` : `${row.name} removed from ${branchName}`)} />
  );
}

export function BranchPrice({ row, api, perms, className }: RowProps & { className?: string }) {
  if (!perms.canPrice) {
    return <span className="tabular">{row.customPrice !== null ? formatAED(row.customPrice) : <span className="text-muted">Same as default</span>}</span>;
  }
  if (!row.assignedRow) return <span className="text-[12px] text-muted">Add to menu to set a price</span>;
  return (
    <PriceInput key={`${row.productId}:${row.customPrice ?? 'default'}`} className={className} productName={row.name}
      defaultPrice={row.basePrice} customPrice={row.customPrice}
      onSave={(price) => void api.setPrice([row.productId], price, price === null ? `${row.name} uses the default price` : `${row.name} price saved`)} />
  );
}

export function PriceChip({ row }: { row: BranchProductRow }) {
  return <StatusChip status={row.customPrice !== null ? 'custom' : 'default'} label={row.customPrice !== null ? 'Custom' : 'Default'} />;
}

export function AvailableSwitch({ row, api, perms, branchName }: RowProps) {
  if (!row.isAssigned) return <span className="text-[13px] text-muted">—</span>;
  return (
    <div className="flex items-center gap-2">
      <Switch tone="success" checked={row.isAvailable} disabled={!perms.canAvail} label={`${row.name} available at ${branchName}`}
        onCheckedChange={(v) => void api.setAvailable(row.productId, v, v ? `${row.name} is available at ${branchName}` : `${row.name} marked sold out at ${branchName}`)} />
      <span className={`text-[12px] font-medium ${row.isAvailable ? 'text-success' : 'text-danger'}`}>{row.isAvailable ? 'Available' : 'Sold out'}</span>
    </div>
  );
}

export function Updated({ row }: { row: BranchProductRow }) {
  return <span className="whitespace-nowrap text-[12px] text-muted" suppressHydrationWarning>{row.updatedAt ? relativeFromNow(row.updatedAt) : 'Never'}</span>;
}
