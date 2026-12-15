'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import { scrollToCategory, sectionId, useCategorySpy } from '../hooks/useCategorySpy';
import { MenuImage } from './MenuImage';
import { useMenu } from './MenuProvider';

/** First view: categories in square gold-bordered frames, matching the cards below. */
export function CategoryTiles() {
  const { data, t } = useMenu();
  return (
    <section aria-labelledby="menu-tiles" className="mx-auto max-w-6xl pt-8 lg:pt-12">
      <h2 id="menu-tiles" className="sr-only">{t.menu.categories}</h2>
      <ul className={cn(
        'no-scrollbar flex snap-x gap-3.5 overflow-x-auto scroll-px-4 px-4 pb-2 sm:scroll-px-6 sm:px-6',
        'lg:flex-wrap lg:justify-center lg:gap-x-8 lg:gap-y-6 lg:overflow-visible',
      )}>
        {data.categories.map((c, i) => {
          const Icon = iconFor(c.icon);
          return (
            <li key={c.id} className="animate-rise shrink-0 snap-start" style={{ animationDelay: `calc(var(--stagger) * ${Math.min(i, 6)})` }}>
              <button type="button" onClick={() => scrollToCategory(c.id)} className="press group flex w-[78px] flex-col items-center gap-2.5 text-center">
                <span className={cn(
                  'relative grid size-[78px] place-items-center overflow-hidden rounded-[14px] border border-gold/50 bg-surface',
                  'transition-[border-color,background-color] duration-[var(--dur-fast)] [@media(hover:hover)]:group-hover:border-gold [@media(hover:hover)]:group-hover:bg-sage-soft/60',
                )}>
                  {c.media
                    ? <MenuImage media={c.media} locale={data.locale} sizes="78px" className="absolute inset-0" fallbackAlt="" />
                    : <Icon className="size-7 text-brand" strokeWidth={1.25} aria-hidden />}
                  <span className="pointer-events-none absolute inset-[3px] rounded-[11px] border border-gold/30" aria-hidden />
                </span>
                <span className="text-[13px] font-medium leading-tight text-ink">{c.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const CAP = 22; // half the pill height: the indicator's rounded ends

/** Sticky pill bar with scroll-spy; one green indicator slides between pills (transform only). */
export function CategoryBar() {
  const { data, t, track } = useMenu();
  const [active, setActive] = useCategorySpy(data.categories, track);
  const barRef = useRef<HTMLDivElement>(null);
  const parts = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 200), { rootMargin: '-57px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Place the three-part indicator (cap, stretched middle, cap) under the active pill.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const place = () => {
      const pill = bar.querySelector<HTMLElement>(`[data-cat="${active}"]`);
      const [start, mid, end] = parts.current;
      if (!pill || !start || !mid || !end) return;
      const x = pill.offsetLeft;
      const w = pill.offsetWidth;
      start.style.transform = `translateX(${x}px)`;
      mid.style.transform = `translateX(${x + CAP - 0.5}px) scaleX(${w - CAP * 2 + 1})`;
      end.style.transform = `translateX(${x + w - CAP}px)`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(bar);
    void document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [active, data.categories]);

  // Keep the active pill visible inside the bar (horizontal only).
  useEffect(() => {
    const bar = barRef.current;
    const pill = bar?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!bar || !pill) return;
    // offsetLeft and scrollLeft share one origin in both directions (negative in RTL), so no mirroring is needed.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bar.scrollTo({ left: pill.offsetLeft + pill.clientWidth / 2 - bar.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  }, [active]);

  // Physical left-0 on purpose: offsetLeft is physical in both directions.
  const part = 'pointer-events-none absolute left-0 top-2 h-11 bg-brand transition-transform duration-[var(--dur-base)] ease-[var(--ease-in-out)] motion-reduce:transition-none';

  return (
    <>
      <div ref={sentinel} aria-hidden className="mt-8 h-px lg:hidden" />
      <nav
        aria-label={t.menu.allItems}
        className={cn(
          'glass sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 border-b lg:hidden',
          'transition-[background-color,border-color] duration-[var(--dur-base)] ease-[var(--ease-out)]',
          stuck ? 'border-line bg-bg/85 backdrop-blur-[16px] backdrop-saturate-[140%]' : 'border-transparent bg-bg',
        )}
      >
        <div ref={barRef} className="no-scrollbar relative mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          <span ref={(el) => { parts.current[0] = el; }} aria-hidden className={cn(part, 'w-[22px] rounded-l-full')} />
          <span ref={(el) => { parts.current[1] = el; }} aria-hidden className={cn(part, 'w-px origin-left')} />
          <span ref={(el) => { parts.current[2] = el; }} aria-hidden className={cn(part, 'w-[22px] rounded-r-full')} />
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
                  'press relative z-10 inline-flex h-11 shrink-0 items-center rounded-full px-4 text-[14px] font-medium',
                  'transition-colors duration-[var(--dur-base)] ease-[var(--ease-out)]',
                  on ? 'text-brand-contrast' : 'text-muted [@media(hover:hover)]:hover:text-ink',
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
