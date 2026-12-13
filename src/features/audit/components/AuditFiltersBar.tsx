'use client';

import { useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Field, Input, Select } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { auditQuery, type AuditFilters } from '../filters';
import { ENTITY_LABELS } from '../values';

type Props = {
  filters: AuditFilters;
  branches: { id: string; name: string }[];
  actors: { id: string; email: string }[];
  today: string;
};

/** Filters live in the URL so a filtered view can be shared or bookmarked. */
export function AuditFiltersBar({ filters, branches, actors, today }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<AuditFilters>) =>
    startTransition(() => router.push(`${pathname}${auditQuery(filters, { ...patch, page: 1 })}`));
  const active = Boolean(filters.entity || filters.branch || filters.actor || filters.from || filters.to);

  return (
    <div className="grid gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto_auto_auto] xl:items-end">
      <Field label="What changed">
        {(id) => (
          <Select id={id} value={filters.entity ?? ''} onChange={(e) => set({ entity: e.target.value || null })}>
            <option value="">Everything</option>
            {Object.entries(ENTITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Branch">
        {(id) => (
          <Select id={id} value={filters.branch ?? ''} onChange={(e) => set({ branch: e.target.value || null })}>
            <option value="">All branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        )}
      </Field>
      {actors.length > 1 ? (
        <Field label="Changed by">
          {(id) => (
            <Select id={id} value={filters.actor ?? ''} onChange={(e) => set({ actor: e.target.value || null })}>
              <option value="">Anyone</option>
              {actors.map((a) => <option key={a.id} value={a.id}>{a.email}</option>)}
            </Select>
          )}
        </Field>
      ) : <span className="hidden xl:block" />}
      <Field label="From">
        {(id) => <Input id={id} type="date" value={filters.from ?? ''} max={filters.to ?? today} onChange={(e) => set({ from: e.target.value || null })} className="xl:w-40" />}
      </Field>
      <Field label="To">
        {(id) => <Input id={id} type="date" value={filters.to ?? ''} min={filters.from ?? undefined} max={today} onChange={(e) => set({ to: e.target.value || null })} className="xl:w-40" />}
      </Field>
      <div className="flex items-center gap-2">
        <Button variant="ghost" disabled={!active || pending}
          onClick={() => startTransition(() => router.push(pathname))}>Clear filters</Button>
        {pending ? <Loader2 className="size-4 animate-spin text-muted" aria-label="Loading" /> : null}
      </div>
    </div>
  );
}
