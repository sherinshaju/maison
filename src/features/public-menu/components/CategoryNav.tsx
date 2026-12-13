'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import { useMenu } from './MenuProvider';

export const sectionId = (categoryId: string) => `cat-${categoryId}`;

function scrollToCategory(id: string) {
  const el = document.getElementById(sectionId(id));
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/** First view: inviting category tiles (reference design). */
export function CategoryTiles() {
  const { data, t } = useMenu();
  return (
    <section aria-labelledby="menu-tiles" className="mx-auto max-w-6xl pt-6 sm:px-6">
      <h2 id="menu-tiles" className="sr-only">{t.menu.categories}</h2>
      <ul className={cn(
        'no-scrollbar grid snap-x snap-mandatory scroll-px-4 auto-cols-[27%] grid-flow-col gap-2.5 overflow-x-auto px-4 pb-1',
        'sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-5 sm:overflow-visible sm:px-0 lg:grid-cols-10',
      )}>
        {data.categories.map((c, i) => {
          const Icon = iconFor(c.icon);
          return (
            <li key={c.id} className="animate-rise snap-start" style={{ animationDelay: `${Math.min(i, 8) * 28}ms` }}>
              <button
                type="button"
                onClick={() => scrollToCategory(c.id)}
                className={cn(
                  'press flex h-full min-h-[84px] w-full flex-col items-center justify-center gap-1.5 rounded-[var(--radius-tile)] px-2 py-3',
                  'border border-line bg-surface text-center transition-[border-color,background-color] duration-[var(--dur-fast)]',
                  '[@media(hover:hover)]:hover:border-gold/70',
                )}
              >
                <Icon className="size-6 text-gold" strokeWidth={1.5} aria-hidden />
                <span className="text-[13px] font-medium leading-tight text-ink">{c.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Sticky pill bar with scroll-spy (maison-motion §3: indicator slides, bar follows). */
export function CategoryBar() {
  const { data, t, track } = useMenu();
  const [active, setActive] = useState<string | null>(data.categories[0]?.id ?? null);
  const barRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = data.categories.map((c) => document.getElementById(sectionId(c.id))).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const id = visible[0]?.target.id.replace('cat-', '');
        if (id) {
          setActive(id);
          track({ event_type: 'category_view', category_id: id });
        }
      },
      { rootMargin: '-96px 0px -55% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [data.categories, track]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep the active pill visible inside the bar (horizontal only).
  useEffect(() => {
    const bar = barRef.current;
    const pill = bar?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!bar || !pill) return;
    // RTL scroll positions run from 0 down to -(scrollWidth - clientWidth).
    const rtlOffset = getComputedStyle(bar).direction === 'rtl' ? bar.scrollWidth - bar.clientWidth : 0;
    const target = pill.offsetLeft + pill.clientWidth / 2 - bar.clientWidth / 2 - rtlOffset;
    bar.scrollTo({ left: target, behavior: 'smooth' });
  }, [active]);

  return (
    <>
      <div ref={sentinel} aria-hidden className="h-px" />
      <nav
        aria-label={t.menu.allItems}
        className={cn(
          'glass sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow] duration-[var(--dur-base)]',
          stuck ? 'border-line bg-bg/85 shadow-[0_8px_24px_rgb(8_42_31/0.06)] backdrop-blur-[16px] backdrop-saturate-[140%]' : 'border-transparent bg-bg',
        )}
      >
        <div ref={barRef} className="no-scrollbar relative mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          {data.categories.map((c) => {
            const on = c.id === active;
            return (
              <a
                key={c.id}
                href={`#${sectionId(c.id)}`}
                data-cat={c.id}
                aria-current={on ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setActive(c.id);
                  scrollToCategory(c.id);
                }}
                className={cn(
                  'press relative inline-flex h-10 shrink-0 items-center rounded-full px-4 text-[14px] font-medium',
                  'transition-[background-color,color,border-color] duration-[var(--dur-base)] ease-[var(--ease-out)]',
                  on ? 'bg-brand text-brand-contrast' : 'border border-line bg-surface text-ink hover:border-gold/60',
                )}
              >
                {c.name}
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
