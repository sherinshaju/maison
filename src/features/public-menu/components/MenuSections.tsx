'use client';

import { useMemo } from 'react';
import type { MenuProduct } from '../types';
import { sectionId } from '../hooks/useCategorySpy';
import { CategoryRail } from './CategoryRail';
import { FeatureCard } from './FeatureCard';
import { ProductRow } from './ProductRow';
import { useMenu } from './MenuProvider';

export function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <h2 id={id} className="text-[28px] lg:text-[34px]">{children}</h2>
      <span className="gold-fade flex-1 opacity-70" aria-hidden />
    </div>
  );
}

/** Featured products ("Our favourites"): the photo-led moment of the menu. */
export function Favourites() {
  const { data, t } = useMenu();
  // Photographed favourites lead (stable order otherwise), so the row opens on real food.
  const featured = data.products
    .filter((p) => p.is_featured && p.is_available)
    .sort((a, b) => Number(b.media.length > 0) - Number(a.media.length > 0))
    .slice(0, 6);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="menu-favourites" data-reveal="" className="mx-auto max-w-6xl pt-10 lg:pt-14">
      <div className="px-4 sm:px-6"><SectionHeading id="menu-favourites">{t.menu.favourites}</SectionHeading></div>
      <ul className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:scroll-px-6 sm:px-6 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible">
        {featured.map((p) => (
          <li key={p.id} className="w-[62%] max-w-[280px] shrink-0 snap-start sm:w-[36%] lg:w-auto lg:max-w-none">
            <FeatureCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every category with its products, in menu order; a category rail sits beside it on wide screens. */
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
    <div className="mx-auto max-w-6xl px-4 pb-4 pt-6 sm:px-6 lg:grid lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-16 lg:pt-16">
      <CategoryRail />
      <div className="space-y-12 lg:space-y-16">
        {data.categories.map((c) => {
          const items = byCategory.get(c.id) ?? [];
          return (
            <section key={c.id} id={sectionId(c.id)} aria-labelledby={`${sectionId(c.id)}-h`} className="scroll-mt-1">
              <div data-reveal="">
                <SectionHeading id={`${sectionId(c.id)}-h`}>{c.name}</SectionHeading>
                {c.description ? <p className="mt-1.5 max-w-[65ch] text-muted">{c.description}</p> : null}
              </div>
              <ul className="mt-2 grid lg:grid-cols-2 lg:gap-x-14">
                {items.map((p) => (
                  <li key={p.id} data-reveal="" className="border-b border-line"><ProductRow product={p} /></li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
