'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { MenuImage } from './MenuImage';
import { useMenu } from './MenuProvider';

/**
 * Swipeable banner carousel: native scroll-snap (1:1 tracking + momentum for free), dots,
 * arrows only for fine pointers, slow autoplay that stops on touch and under reduced motion.
 */
export function BannerCarousel() {
  const { data, t, track } = useMenu();
  const banners = data.banners;
  const track_ = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((i: number) => {
    const el = track_.current;
    if (!el) return;
    const n = banners.length;
    const next = ((i % n) + n) % n;
    const slide = el.children[next] as HTMLElement | undefined;
    const first = el.children[0] as HTMLElement | undefined;
    // Horizontal only (never moves the page); works for LTR and RTL scroll origins.
    if (slide && first) el.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: 'smooth' });
  }, [banners.length]);

  // Which slide is visible.
  useEffect(() => {
    const el = track_.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const i = Number((e.target as HTMLElement).dataset.index);
            setIndex(i);
            track({ event_type: 'banner_view', banner_id: banners[i]?.id });
          }
        }
      },
      { root: el, threshold: [0.6] },
    );
    Array.from(el.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [banners, track]);

  // Autoplay every 6s unless the guest touched it or prefers reduced motion.
  useEffect(() => {
    if (paused || banners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => go(index + 1), 6000);
    return () => clearInterval(id);
  }, [paused, index, banners.length, go]);

  if (!banners.length) return null;
  const rtl = data.locale === 'ar';

  return (
    <section aria-roledescription="carousel" aria-label={t.menu.offers} className="relative mx-auto max-w-6xl sm:px-6 sm:pt-5">
      <div
        ref={track_}
        onPointerDown={() => setPaused(true)}
        onFocus={() => setPaused(true)}
        className="no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain sm:rounded-[var(--radius-card)]"
      >
        {banners.map((b, i) => {
          const body = (
            <>
              <MenuImage media={b.media} locale={data.locale} priority={i === 0} sizes="(min-width: 1152px) 1104px, 100vw"
                className="absolute inset-0" fallbackAlt={b.title} />
              {b.headline ? (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-deep/85 via-brand-deep/35 to-transparent p-5 pt-16 sm:p-8">
                  <p className="font-display text-[28px] font-semibold leading-tight text-brand-contrast sm:text-[40px]">{b.headline}</p>
                  {b.subline ? <p className="mt-1 text-[15px] text-brand-contrast/85">{b.subline}</p> : null}
                </div>
              ) : null}
            </>
          );
          return (
            <div key={b.id} data-index={i} role="group" aria-roledescription="slide"
              aria-label={`${t.menu.slide} ${i + 1} ${t.menu.of} ${banners.length}`}
              className="relative aspect-[16/10] w-full shrink-0 snap-start sm:aspect-[21/8]">
              {b.click_url ? (
                <a href={b.click_url} target="_blank" rel="noopener noreferrer" className="absolute inset-0"
                  onClick={() => track({ event_type: 'banner_click', banner_id: b.id })}>{body}</a>
              ) : body}
            </div>
          );
        })}
      </div>
      {banners.length > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {banners.map((b, i) => (
              <span key={b.id} className={cn('h-1.5 w-1.5 rounded-full bg-brand-contrast/50 transition-[transform,background-color] duration-[var(--dur-base)]',
                i === index && 'scale-x-[2.6] bg-brand-contrast')} />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 start-0 end-0 hidden items-center justify-between px-9 [@media(hover:hover)_and_(pointer:fine)]:flex">
            <ArrowButton label={t.menu.previous} onClick={() => go(index - 1)}>{rtl ? <ChevronRight /> : <ChevronLeft />}</ArrowButton>
            <ArrowButton label={t.menu.next} onClick={() => go(index + 1)}>{rtl ? <ChevronLeft /> : <ChevronRight />}</ArrowButton>
          </div>
        </>
      ) : null}
    </section>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="press pointer-events-auto grid size-11 place-items-center rounded-full bg-surface/90 text-brand shadow-[var(--shadow-raised)] [&_svg]:size-5">
      {children}
    </button>
  );
}
