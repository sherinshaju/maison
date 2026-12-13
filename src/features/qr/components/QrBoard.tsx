'use client';

import { useMemo, useState } from 'react';
import { QrCode, Search } from 'lucide-react';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import type { QrItem } from '../types';
import { QrCard } from './QrCard';
import { ScrollToHash } from './QrClientControls';

/** QR codes for every branch the user can see (S5.1). */
export function QrBoard({ items, canRegenerate }: { items: QrItem[]; canRegenerate: boolean }) {
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.slug.includes(q));
  }, [items, query]);

  if (!items.length) {
    return <EmptyState icon={QrCode} title="No branches to show" body="QR codes appear here for the branches you can see. Ask a Super Admin if one is missing." />;
  }

  return (
    <div className="space-y-5">
      <ScrollToHash />
      {items.length > 3 ? (
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search branches</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search branches" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
      ) : null}
      {list.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {list.map((item) => <QrCard key={item.id} item={item} canRegenerate={canRegenerate} />)}
        </ul>
      ) : (
        <EmptyState icon={Search} title="No branches match your search" body="Try the branch name or its link." />
      )}
    </div>
  );
}
