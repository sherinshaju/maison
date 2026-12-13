'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Tags } from 'lucide-react';
import { EmptyState, Panel } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { iconFor } from '@/components/ui/icons';
import type { Term } from '../api/getSettings';
import { TermDialog } from './TermDialog';

type Props = { kind: 'label' | 'allergen'; title: string; description: string; terms: Term[] };

/** Dietary labels or allergens: English + Arabic names, searchable, add and rename. */
export function TermList({ kind, title, description, terms }: Props) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Term | 'new' | null>(null);
  const noun = kind === 'label' ? 'label' : 'allergen';
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms.filter((t) => !q || t.name_en.toLowerCase().includes(q) || t.name_ar.includes(q));
  }, [terms, query]);

  return (
    <Panel title={title} padded={false}
      actions={<Button size="sm" variant="secondary" onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>Add {noun}</Button>}>
      <div className="space-y-3 p-5">
        <p className="text-[13px] text-muted">{description}</p>
        {terms.length > 6 ? (
          <label className="relative block">
            <span className="sr-only">Search {title.toLowerCase()}</span>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input type="search" placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
          </label>
        ) : null}
        {shown.length ? (
          <ul className="divide-y divide-line rounded-[var(--radius-tile)] border border-line">
            {shown.map((t) => {
              const Icon = kind === 'label' ? iconFor(t.icon) : null;
              return (
                <li key={t.key} className="flex items-center gap-3 px-3 py-2">
                  {Icon ? <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft/70 text-brand"><Icon className="size-[18px]" aria-hidden /></span> : null}
                  <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-2">
                    <span className="truncate font-medium">{t.name_en}</span>
                    <span className="truncate text-muted font-[family-name:var(--font-body-arabic)]" lang="ar" dir="rtl">{t.name_ar}</span>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Edit ${t.name_en}`} onClick={() => setEditing(t)}>
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={Tags} title={terms.length ? 'Nothing matches' : `No ${title.toLowerCase()} yet`}
            body={terms.length ? 'Try another name.' : `Add the first ${noun} so it can be ticked on products.`} />
        )}
      </div>
      {editing ? <TermDialog key={editing === 'new' ? 'new' : editing.key} kind={kind} term={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
    </Panel>
  );
}
