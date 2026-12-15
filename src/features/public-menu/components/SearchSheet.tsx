'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { buildSearchIndex, searchProducts } from '../utils/search';
import { ProductRow } from './ProductRow';
import { useMenu } from './MenuProvider';

/**
 * Menu search (stories: docs/user-stories/README.md S4.6). Filters the products already on the page,
 * so prices and sold-out states are this branch's. The query is never sent anywhere and stays
 * while the guest opens a result and comes back.
 */
export function SearchSheet() {
  const { data, t, sheet, close } = useMenu();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const input = useRef<HTMLInputElement>(null);
  const index = useMemo(() => buildSearchIndex(data), [data]);
  const results = useMemo(() => searchProducts(index, deferred), [index, deferred]);
  const typed = deferred.trim().length > 0;

  const pick = (name: string) => {
    setQuery(name);
    input.current?.focus();
  };

  return (
    <Sheet
      open={sheet?.kind === 'search'}
      onOpenChange={(o) => !o && close()}
      title={t.menu.searchOpen}
      hideTitle
      closeLabel={t.menu.close}
      dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
      initialFocus={input}
      className="h-[92dvh]"
    >
      <div className="sticky top-0 z-[5] bg-surface px-4 pb-3 pe-[4.25rem] pt-1">
        <label className="relative block">
          <span className="sr-only">{t.menu.searchOpen}</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            placeholder={t.menu.searchPlaceholder}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={60}
            className="h-12 w-full rounded-[12px] border border-line bg-bg ps-11 pe-11 text-[16px] text-ink outline-none placeholder:text-muted focus:border-brand [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button type="button" onClick={() => pick('')} aria-label={t.menu.searchClear}
              className="press absolute end-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted">
              <X className="size-[18px]" aria-hidden />
            </button>
          ) : null}
        </label>
      </div>

      <div className="px-4">
        <p aria-live="polite" className="sr-only">
          {typed ? (results.length === 1 ? t.menu.searchResultsOne : t.menu.searchResults.replace('{n}', String(results.length))) : ''}
        </p>

        {!typed ? (
          <div className="animate-fade pt-3">
            <p className="text-muted">{t.menu.searchHint}</p>
            <h3 className="mt-6 text-[13px] font-medium text-muted">{t.menu.searchBrowse}</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {data.categories.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => pick(c.name)}
                    className="press inline-flex h-11 items-center rounded-full border border-line px-4 text-[14px] font-medium transition-colors duration-[var(--dur-fast)] [@media(hover:hover)]:hover:border-sage">
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : results.length ? (
          <>
            <p aria-hidden className="pt-1 text-[13px] font-medium text-muted">
              {results.length === 1 ? t.menu.searchResultsOne : t.menu.searchResults.replace('{n}', String(results.length))}
            </p>
            <ul>
              {results.map((p) => (
                <li key={p.id} className="border-b border-line last:border-b-0">
                  <ProductRow product={p} showFeatured={false} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="animate-fade pt-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-sage-soft">
              <Search className="size-6 text-brand" strokeWidth={1.5} aria-hidden />
            </span>
            <p className="display mt-4 text-[20px]">
              {t.menu.searchEmptyTitle.replace('{q}', deferred.trim())}
            </p>
            <p className="mt-1.5 text-muted">{t.menu.searchEmptyBody}</p>
            <button type="button" onClick={() => pick('')}
              className="press mt-5 inline-flex h-11 items-center rounded-full border border-line px-5 text-[14px] font-medium">
              {t.menu.searchClear}
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
