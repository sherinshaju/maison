'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, UtensilsCrossed } from 'lucide-react';
import { EmptyState } from '@/components/admin/Display';
import { Checkbox, Input, Select } from '@/components/admin/Field';
import { buttonClass } from '@/components/ui/Button';
import { filterProducts, type ProductFilters } from '../utils';
import type { Option, ProductListItem } from '../types';
import { ProductCards, ProductTable } from './ProductListItems';

type Props = { products: ProductListItem[]; categories: Option[]; initial: ProductFilters };

/** Keeps filters in the URL so a filtered list can be shared or reloaded. */
function syncUrl(f: ProductFilters) {
  const params = new URLSearchParams();
  if (f.query) params.set('q', f.query);
  if (f.category) params.set('category', f.category);
  if (f.status) params.set('status', f.status);
  if (f.showArchived) params.set('archived', '1');
  const qs = params.toString();
  window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
}

export function ProductList({ products, categories, initial }: Props) {
  const [filters, setFilters] = useState<ProductFilters>(initial);
  const shown = useMemo(() => filterProducts(products, filters), [products, filters]);
  const archivedCount = products.filter((p) => p.status === 'archived').length;

  function update(patch: Partial<ProductFilters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    syncUrl(next);
  }

  if (!products.length) {
    return (
      <EmptyState icon={UtensilsCrossed} title="No products yet" body="Add your first product, then choose which branches show it."
        action={<Link href="/admin/products/new" className={buttonClass('primary')}><Plus className="size-4" aria-hidden />Add product</Link>} />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_180px]">
        <label className="relative block">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search by name, web address or SKU" value={filters.query}
            onChange={(e) => update({ query: e.target.value })} className="ps-10" />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <Select value={filters.category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </label>
        <label>
          <span className="sr-only">Status</span>
          <Select value={filters.status} onChange={(e) => update({ status: e.target.value as ProductFilters['status'] })}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </Select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Checkbox label={`Show archived products (${archivedCount})`} checked={filters.showArchived}
          onChange={(e) => update({ showArchived: e.target.checked })} />
        <p className="text-[13px] text-muted" aria-live="polite">{shown.length} of {products.length} products</p>
      </div>
      {shown.length ? (
        <>
          <div className="md:hidden"><ProductCards products={shown} /></div>
          <div className="hidden md:block"><ProductTable products={shown} /></div>
        </>
      ) : (
        <EmptyState icon={Search} title="Nothing matches" body="Try another search, category or status." />
      )}
    </div>
  );
}
