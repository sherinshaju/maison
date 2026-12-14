'use client';

import { useEffect, useState } from 'react';
import type { MenuCategory } from '../types';
import type { MenuEvents } from './useMenuEvents';

export const sectionId = (categoryId: string) => `cat-${categoryId}`;

export function scrollToCategory(id: string) {
  const el = document.getElementById(sectionId(id));
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/** Which category section is being read (IntersectionObserver, never a scroll handler). */
export function useCategorySpy(categories: MenuCategory[], track?: MenuEvents['track']) {
  const [active, setActive] = useState<string | null>(categories[0]?.id ?? null);

  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(sectionId(c.id))).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const id = visible[0]?.target.id.replace('cat-', '');
        if (id) {
          setActive(id);
          track?.({ event_type: 'category_view', category_id: id });
        }
      },
      { rootMargin: '-132px 0px -55% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [categories, track]);

  return [active, setActive] as const;
}
