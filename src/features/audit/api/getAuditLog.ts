import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { AdminUser } from '@/lib/auth/session';
import { describeAudit, type AuditRow } from '../describe';
import { auditRpcArgs, type AuditFilters } from '../filters';
import { auditChanges, ENTITY_LABELS, type AuditLookups, type Change, type Values } from '../values';

export type AuditEntry = {
  id: string;
  createdAt: string;
  actor: string;
  action: 'insert' | 'update' | 'delete' | string;
  entityLabel: string;
  description: string;
  changes: Change[];
};

type RpcRow = AuditRow & { id: number | string; created_at: string; actor_id: string | null; actor_email: string | null; total: number | string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** English name per id from a *_translations table (Arabic only as a fallback). */
async function translated(supabase: Supabase, table: string, idCol: string, nameCol: string, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await supabase.from(table).select(`${idCol}, locale, ${nameCol}`).in(idCol, ids);
  const rows = (data ?? []) as unknown as Record<string, string>[];
  const map = new Map<string, string>();
  for (const r of rows.sort((a, b) => Number(a.locale === 'en') - Number(b.locale === 'en'))) map.set(r[idCol], r[nameCol]);
  return map;
}

function idsFor(rows: RpcRow[], types: string[]): string[] {
  return [...new Set(rows.filter((r) => types.includes(r.entity_type) && r.entity_id).map((r) => r.entity_id as string))];
}

/** Names for the ids on this page only (cheap: one query per entity kind, all RLS-scoped). */
async function loadLookups(supabase: Supabase, user: AdminUser, rows: RpcRow[]): Promise<AuditLookups> {
  const userIds = idsFor(rows, ['user_roles', 'user_branches', 'profiles']);
  const [products, categories, offers, banners, roles, permissions, profiles] = await Promise.all([
    translated(supabase, 'product_translations', 'product_id', 'name', idsFor(rows, ['products', 'product_translations', 'product_media', 'branch_products'])),
    translated(supabase, 'category_translations', 'category_id', 'name', idsFor(rows, ['categories', 'category_translations'])),
    translated(supabase, 'offer_translations', 'offer_id', 'title', idsFor(rows, ['offers', 'offer_translations', 'offer_branches'])),
    translated(supabase, 'banner_translations', 'banner_id', 'title', idsFor(rows, ['banners', 'banner_branches'])),
    supabase.from('roles').select('id, name'),
    supabase.from('permissions').select('key, label'),
    // Readable for users.manage; others just see short ids for people.
    userIds.length ? supabase.from('profiles').select('user_id, email').in('user_id', userIds) : Promise.resolve({ data: [] }),
  ]);
  return {
    products, categories, offers, banners,
    branches: new Map(user.branches.map((b) => [b.id, b.name])),
    roles: new Map(((roles.data ?? []) as { id: string; name: string }[]).map((r) => [r.id, r.name])),
    permissions: new Map(((permissions.data ?? []) as { key: string; label: string }[]).map((p) => [p.key, p.label])),
    users: new Map(((profiles.data ?? []) as { user_id: string; email: string | null }[]).map((p) => [p.user_id, p.email ?? ''])),
  };
}

/** One page of the audit log (public.admin_audit_log re-checks audit.view in the database). */
export async function getAuditLog(user: AdminUser, filters: AuditFilters): Promise<{ entries: AuditEntry[]; total: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_audit_log', auditRpcArgs(filters));
  if (error) throw error;
  const rows = (data ?? []) as RpcRow[];
  const lk = await loadLookups(supabase, user, rows);
  return {
    total: rows.length ? Number(rows[0].total) : 0,
    entries: rows.map((r) => ({
      id: String(r.id),
      createdAt: r.created_at,
      actor: r.actor_email ?? (r.actor_id ? 'Removed user' : 'System'),
      action: r.action,
      entityLabel: ENTITY_LABELS[r.entity_type] ?? r.entity_type,
      description: describeAudit(r, lk),
      changes: auditChanges(r.action, r.old_values as Values | null, r.new_values as Values | null, lk),
    })),
  };
}

/** People who can be picked in the "Changed by" filter (only readable with users.manage). */
export async function getAuditActors(): Promise<{ id: string; email: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('profiles').select('user_id, email').order('email');
  return ((data ?? []) as { user_id: string; email: string | null }[]).filter((p) => p.email).map((p) => ({ id: p.user_id, email: p.email as string }));
}
