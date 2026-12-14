'use client';

import { useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import type { MenuProduct } from '../types';
import { MenuImage } from './MenuImage';
import { VideoSlide } from './ProductGallery';
import { useMenu } from './MenuProvider';

const CONTROL = cn(
  'press grid size-11 place-items-center rounded-full border border-brand-contrast/35 text-brand-contrast',
  'transition-colors duration-[var(--dur-fast)] hover:border-gold hover:text-gold disabled:opacity-30 [&_svg]:size-5',
);

/**
 * Full-screen photos of one product, opened by holding a listing photo. Swipe (native
 * scroll-snap) or use the arrows to move between photos; close with the button, Escape,
 * the backdrop or the phone's back button.
 */
export function PhotoViewer() {
  const { data, t, sheet, close } = useMenu();
  const product = sheet?.kind === 'photos' ? data.products.find((p) => p.id === sheet.id && p.media.length) : undefined;

  return (
    <Dialog.Root open={Boolean(product)} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-brand-deep/95 data-[state=open]:animate-fade" />
        <Dialog.Content
          dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
          aria-describedby={undefined}
          className="on-dark fixed inset-0 z-[61] flex flex-col text-brand-contrast outline-none data-[state=open]:animate-rise"
        >
          {product ? <Photos key={product.id} product={product} /> : <Dialog.Title className="sr-only">{t.menu.photo}</Dialog.Title>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Photos({ product }: { product: MenuProduct }) {
  const { data, t, close } = useMenu();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = product.media.length;
  const rtl = data.locale === 'ar';

  const go = (i: number) => {
    const el = track.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !slide || !first) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="min-w-0">
          <Dialog.Title className="display truncate text-[20px] leading-tight">{product.name}</Dialog.Title>
          {count > 1 ? (
            <p aria-live="polite" className="tabular text-[13px] text-brand-contrast/75">
              {t.menu.photo} {index + 1} {t.menu.of} {count}
            </p>
          ) : null}
        </div>
        <Dialog.Close className={CONTROL} aria-label={t.menu.close}><X aria-hidden /></Dialog.Close>
      </div>

      {/* Tapping the empty area around a photo closes the viewer, like a backdrop. */}
      <div
        ref={track}
        onClick={(e) => { if (!(e.target as HTMLElement).closest('img, video')) close(); }}
        onScroll={(e) => setIndex(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-contain"
      >
        {product.media.map((m, i) => (
          <div key={m.id} className="flex h-full w-full shrink-0 snap-center items-center justify-center p-3 sm:p-8">
            {m.type === 'video' ? (
              <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-[16px]">
                <VideoSlide media={m} label={`${t.menu.playVideo}: ${product.name}`} />
              </div>
            ) : (
              <MenuImage media={m} locale={data.locale} sizes="100vw" priority={i === 0} fit="contain"
                className="h-full w-full" fallbackAlt={product.name} />
            )}
          </div>
        ))}
      </div>

      {count > 1 ? (
        <div className="flex items-center justify-center gap-3 px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-2">
          <button type="button" className={CONTROL} aria-label={t.menu.previous} disabled={index === 0} onClick={() => go(index - 1)}>
            {rtl ? <ChevronRight aria-hidden /> : <ChevronLeft aria-hidden />}
          </button>
          <button type="button" className={CONTROL} aria-label={t.menu.next} disabled={index === count - 1} onClick={() => go(index + 1)}>
            {rtl ? <ChevronLeft aria-hidden /> : <ChevronRight aria-hidden />}
          </button>
        </div>
      ) : <div className="pb-[max(env(safe-area-inset-bottom),1rem)]" />}
    </>
  );
}
