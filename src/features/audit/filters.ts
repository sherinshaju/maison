// Audit log filters, kept in the URL (maison-code-standards rule 5). Pure.
import { addDays, dubaiMidnightIso, isDay } from '@/features/analytics';
import { ENTITY_LABELS } from './values';

export const PAGE_SIZE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AuditFilters = {
  entity: string | null;
  branch: string | null;
  actor: string | null;
  /** Dubai calendar days, inclusive. */
  from: string | null;
  to: string | null;
  page: number;
};

export type AuditSearchParams = { entity?: string; branch?: string; actor?: string; from?: string; to?: string; page?: string };

export function parseAuditFilters(sp: AuditSearchParams, allowedBranchIds: string[]): AuditFilters {
  let from = isDay(sp.from) ? sp.from : null;
  let to = isDay(sp.to) ? sp.to : null;
  if (from && to && from > to) [from, to] = [to, from];
  const page = Math.floor(Number(sp.page));
  return {
    entity: sp.entity && sp.entity in ENTITY_LABELS ? sp.entity : null,
    branch: sp.branch && UUID.test(sp.branch) && allowedBranchIds.includes(sp.branch) ? sp.branch : null,
    actor: sp.actor && UUID.test(sp.actor) ? sp.actor : null,
    from,
    to,
    page: Number.isFinite(page) && page > 1 ? Math.min(page, 10_000) : 1,
  };
}

/** Arguments for public.admin_audit_log(). Dates become Dubai midnights; `to` is exclusive (next day). */
export function auditRpcArgs(f: AuditFilters) {
  return {
    p_entity_type: f.entity,
    p_branch: f.branch,
    p_actor: f.actor,
    p_from: f.from ? dubaiMidnightIso(f.from) : null,
    p_to: f.to ? dubaiMidnightIso(addDays(f.to, 1)) : null,
    p_limit: PAGE_SIZE,
    p_offset: (f.page - 1) * PAGE_SIZE,
  };
}

/** URL query for a filter set (page 1 is omitted). */
export function auditQuery(f: AuditFilters, overrides: Partial<AuditFilters> = {}): string {
  const next = { ...f, ...overrides };
  const q = new URLSearchParams();
  for (const key of ['entity', 'branch', 'actor', 'from', 'to'] as const) if (next[key]) q.set(key, next[key] as string);
  if (next.page > 1) q.set('page', String(next.page));
  const s = q.toString();
  return s ? `?${s}` : '';
}
