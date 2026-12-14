'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { BrandLockup } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { HERO_MARK_ID } from './MenuHeader';
import { MenuImage } from './MenuImage';
import { useMenu } from './MenuProvider';

const HERO_HEIGHT = 'h-[min(76svh,600px)] min-h-[440px] lg:h-[min(74vh,700px)]';

/**
 * Immersive hero. Native scroll-snap gives 1:1 swipe tracking and momentum for free; the progress
 * segment is also the autoplay timer (its animation end advances the slide), so autoplay stops by
 * itself under reduced motion and whenever the guest touches the carousel.
 */
export function BannerCarousel() {
  const { data, t, track } = useMenu();
  const banners = data.banners;
  const track_ = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  const go = useCallback((i: number) => {
    const el = track_.current;
    if (!el) return;
    const n = banners.length;
    const next = ((i % n) + n) % n;
    const slide = el.children[next] as HTMLElement | undefined;
    const first = el.children[0] as HTMLElement | undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Horizontal only (never moves the page); works for LTR and RTL scroll origins.
    if (slide && first) el.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  }, [banners.length]);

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

  const rtl = data.locale === 'ar';
  const many = banners.length > 1;

  return (
    <section
      aria-roledescription={banners.length ? 'carousel' : undefined}
      aria-label={banners.length ? t.menu.offers : undefined}
      className={cn('on-dark relative isolate overflow-hidden bg-brand-deep text-brand-contrast', banners.length ? HERO_HEIGHT : 'h-[300px]')}
    >
      <div
        ref={track_}
        onPointerDown={() => setPaused(true)}
        onFocus={() => setPaused(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {banners.map((b, i) => {
          const body = (
            <>
              <MenuImage media={b.media} locale={data.locale} priority={i === 0} sizes="100vw" className="absolute inset-0" fallbackAlt={b.title} />
              <div className="absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-brand-deep/90 via-brand-deep/45 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 h-[64%] bg-gradient-to-t from-brand-deep via-brand-deep/65 to-transparent" aria-hidden />
              {b.headline ? (
                <div className={cn('absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-14 sm:px-6 lg:pb-20', i === 0 && 'animate-rise')}>
                  <p className="display max-w-[17ch] text-balance text-[34px] leading-[1.1] sm:text-[46px] lg:text-[60px]">{b.headline}</p>
                  {b.subline ? <p className="mt-2 max-w-[44ch] text-[15px] text-brand-contrast/85 lg:text-[17px]">{b.subline}</p> : null}
                </div>
              ) : null}
            </>
          );
          return (
            <div key={b.id} data-index={i} role="group" aria-roledescription="slide"
              aria-label={`${t.menu.slide} ${i + 1} ${t.menu.of} ${banners.length}`}
              className="relative h-full w-full shrink-0 snap-start">
              {b.click_url ? (
                <a href={b.click_url} target="_blank" rel="noopener noreferrer" className="absolute inset-0"
                  onClick={() => track({ event_type: 'banner_click', banner_id: b.id })}>{body}</a>
              ) : body}
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-6 pt-[calc(env(safe-area-inset-top)+4.25rem)]">
        <h1 className="sr-only">{t.brand.name}: {data.branch.name}</h1>
        <div aria-hidden><BrandLockup name={t.brand.name} tagline={t.brand.tagline} size="lg" className="animate-fade" /></div>
      </div>
      <span id={HERO_MARK_ID} aria-hidden className="pointer-events-none absolute top-[150px] block h-px w-px" />

      {many ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex max-w-6xl gap-1.5 px-5 sm:px-6 lg:bottom-9" aria-hidden>
            {banners.map((b, i) => (
              <span key={b.id} className="h-[3px] w-10 overflow-hidden rounded-full bg-brand-contrast/30">
                <span
                  onAnimationEnd={i === index ? () => go(index + 1) : undefined}
                  className={cn(
                    'block h-full w-full origin-left bg-brand-contrast rtl:origin-right',
                    i > index && 'scale-x-0',
                    i === index && !paused && !hovered && 'hero-progress',
                  )}
                />
              </span>
            ))}
          </div>
          {/* Autoplay runs longer than 5s, so it always has a visible pause control (WCAG 2.2.2). */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto flex max-w-6xl justify-end gap-2 px-3 sm:px-6 lg:bottom-5">
            <ArrowButton label={paused ? t.menu.playSlides : t.menu.pauseSlides} onClick={() => setPaused((p) => !p)} className="motion-reduce:hidden">
              {paused ? <Play className="fill-current" /> : <Pause className="fill-current" />}
            </ArrowButton>
            <span className="hidden gap-2 [@media(hover:hover)_and_(pointer:fine)]:flex">
            <ArrowButton label={t.menu.previous} onClick={() => { setPaused(true); go(index - 1); }}>{rtl ? <ChevronRight /> : <ChevronLeft />}</ArrowButton>
            <ArrowButton label={t.menu.next} onClick={() => { setPaused(true); go(index + 1); }}>{rtl ? <ChevronLeft /> : <ChevronRight />}</ArrowButton>
            </span>
          </div>
        </>
      ) : null}
    </section>
  );
}

function ArrowButton({ label, onClick, children, className }: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className={cn(
        'press pointer-events-auto grid size-11 place-items-center rounded-full border border-brand-contrast/35 text-brand-contrast [&_svg]:size-[18px]',
        'transition-colors duration-[var(--dur-fast)] hover:border-gold hover:text-gold',
        className,
      )}>
      {children}
    </button>
  );
}
