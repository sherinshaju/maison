'use client';

import { useMemo } from 'react';
import type { MenuProduct } from '../types';
import { ProductRow } from './ProductRow';
import { sectionId } from './CategoryNav';
import { useMenu } from './MenuProvider';

/** Featured products ("Our favourites" in the reference). */
export function Favourites() {
  const { data, t } = useMenu();
  const featured = data.products.filter((p) => p.is_featured && p.is_available).slice(0, 6);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="menu-favourites" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <h2 id="menu-favourites" className="text-[24px]">{t.menu.favourites}</h2>
      <ul className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {featured.map((p, i) => (
          <li key={p.id}><ProductRow product={p} priority={i < 2} showFeatured={false} /></li>
        ))}
      </ul>
    </section>
  );
}

/** Every category with its products, in menu order. */
export function MenuSections() {
  const { data } = useMenu();
  const byCategory = useMemo(() => {
    const map = new Map<string, MenuProduct[]>();
    for (const p of data.products) {
      const list = map.get(p.category_id) ?? [];
      list.push(p);
      map.set(p.category_id, list);
    }
    return map;
  }, [data.products]);

  return (
    <div className="mx-auto max-w-6xl space-y-9 px-4 pb-4 pt-4 sm:px-6">
      {data.categories.map((c) => {
        const items = byCategory.get(c.id) ?? [];
        return (
          <section key={c.id} id={sectionId(c.id)} aria-labelledby={`${sectionId(c.id)}-h`} className="scroll-mt-[72px]">
            <div className="flex items-center gap-3">
              <h2 id={`${sectionId(c.id)}-h`} className="text-[26px]">{c.name}</h2>
              <span className="gold-rule flex-1 opacity-60" aria-hidden />
            </div>
            {c.description ? <p className="mt-1 max-w-[65ch] text-muted">{c.description}</p> : null}
            <ul className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => (
                <li key={p.id}><ProductRow product={p} /></li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
