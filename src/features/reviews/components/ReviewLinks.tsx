'use client';

import { useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import type { BranchRecord } from '@/features/branches/types';
import { matchesBranch } from '@/features/branches/utils';
import { missingLinkCount } from '../utils';
import { ReviewLinkCard } from './ReviewLinkCard';

/** Reviews & branch links: every branch's Google review and Maps link, testable in one place. */
export function ReviewLinks({ branches, canEdit }: { branches: BranchRecord[]; canEdit: boolean }) {
  const [query, setQuery] = useState('');
  const list = useMemo(() => branches.filter((b) => matchesBranch(b, query)), [branches, query]);
  const missing = missingLinkCount(branches);

  if (!branches.length) {
    return <EmptyState icon={Star} title="No branches to show" body="Branches you manage appear here with their Google links." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search branches</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search branches" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <p className="text-[13px] text-muted" aria-live="polite">
          {missing ? <span className="font-medium text-warning">{missing} missing {missing === 1 ? 'link' : 'links'}</span> : 'All links set'} · test every link before launch
        </p>
      </div>
      {list.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {list.map((b) => <ReviewLinkCard key={`${b.id}:${b.updatedAt}`} branch={b} canEdit={canEdit} />)}
        </ul>
      ) : (
        <EmptyState icon={Search} title="No branches match your search" body="Try the branch name, its code or part of its link." />
      )}
    </div>
  );
}
