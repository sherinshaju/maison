'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import type { ProductOption } from '../types';

type Props = { products: ProductOption[]; value: string[]; onChange: (ids: string[]) => void; error?: string };

/** Searchable checklist of active products (by English name) linked to an offer. */
export function ProductChecklist({ products, value, onChange, error }: Props) {
  const [query, setQuery] = useState('');
  const selected = useMemo(() => new Set(value), [value]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.nameAr ?? '').includes(q));
  }, [products, query]);

  const toggle = (id: string) => onChange(selected.has(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium">Linked products (optional)</legend>
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        {value.length ? <Button variant="ghost" size="sm" onClick={() => onChange([])}>Clear ({value.length})</Button> : null}
      </div>
      {products.length ? (
        <ul className="max-h-60 overflow-y-auto rounded-[var(--radius-control)] border border-line">
          {shown.map((p) => (
            <li key={p.id} className="border-b border-line last:border-b-0">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2 hover:bg-bg/60">
                <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="size-[18px] shrink-0 accent-[var(--brand)]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px]">{p.name}</span>
                  {p.category ? <span className="block text-[12px] text-muted">{p.category}</span> : null}
                </span>
              </label>
            </li>
          ))}
          {!shown.length ? <li className="px-3.5 py-6 text-center text-[13px] text-muted">No products match “{query}”.</li> : null}
        </ul>
      ) : (
        <p className="text-[13px] text-muted">No active products yet.</p>
      )}
      <p className="text-[12px] text-muted">{value.length ? `${value.length} product${value.length > 1 ? 's' : ''} linked.` : 'Guests see the offer next to these products.'}</p>
      {error ? <p className="text-[12px] font-medium text-danger" role="alert">{error}</p> : null}
    </fieldset>
  );
}
