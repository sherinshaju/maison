import { formatDateTime } from '@/lib/format/date';
import type { LiveState, PublishStatus, Scope } from './promo';

export type StatusFilter = 'all' | LiveState;
export type ScopeFilter = 'all' | 'global' | 'branch';
export type PromoFilters = { status: StatusFilter; scope: ScopeFilter; query: string };

export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Draft' },
  { value: 'inactive', label: 'Inactive' },
];

/** Live state at `now` (same rule as scheduleStatus, but testable with a fixed clock). */
export function liveState(status: PublishStatus, startAt: string, endAt: string | null, now = Date.now()): LiveState {
  if (status !== 'active') return status;
  if (new Date(startAt).getTime() > now) return 'scheduled';
  if (endAt && new Date(endAt).getTime() <= now) return 'expired';
  return 'active';
}

type Filterable = { status: PublishStatus; start_at: string; end_at: string | null; scope: Scope; search: string };

export function filterPromos<T extends Filterable>(rows: readonly T[], f: PromoFilters, now = Date.now()): T[] {
  const q = f.query.trim().toLowerCase();
  return rows.filter((r) =>
    (f.status === 'all' || liveState(r.status, r.start_at, r.end_at, now) === f.status) &&
    (f.scope === 'all' || r.scope === f.scope) &&
    (!q || r.search.toLowerCase().includes(q)));
}

/** "13 Dec 2026, 9:00 am – 20 Dec 2026, 11:00 pm" in Dubai time. */
export function windowLabel(startAt: string, endAt: string | null): string {
  return endAt ? `${formatDateTime(startAt)} – ${formatDateTime(endAt)}` : `From ${formatDateTime(startAt)}, no end date`;
}
