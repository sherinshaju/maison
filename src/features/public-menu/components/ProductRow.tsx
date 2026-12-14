'use client';

import { Play } from 'lucide-react';
import { Monogram } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import { useChangedSinceMount } from '../hooks/useChangedSinceMount';
import { useLongPress } from '../hooks/useLongPress';
import type { MenuProduct } from '../types';
import { MenuImage } from './MenuImage';
import { Price } from './Price';
import { useMenu } from './MenuProvider';

/**
 * One product, set like a printed menu: name, description, then price and dietary marks.
 * Every row ends in the same square: the photo, or the MSM monogram on green when there is none.
 * Tapping the row opens the product; holding the photo opens it large (PhotoViewer).
 */
export function ProductRow({ product, priority, showFeatured = true }: { product: MenuProduct; priority?: boolean; showFeatured?: boolean }) {
  const { data, t, open } = useMenu();
  const soldOut = !product.is_available;
  const availabilityChanged = useChangedSinceMount(soldOut);
  const media = product.media[0];
  const featured = product.is_featured && showFeatured && !soldOut;
  const hold = useLongPress(() => open('photos', product.id), Boolean(media));

  return (
    <button
      type="button"
      onClick={(e) => open('product', product.id, e.currentTarget)}
      aria-label={`${product.name}${soldOut ? `, ${t.menu.soldOut}` : ''}. ${t.menu.viewDetails}`}
      className="press group flex w-full items-start gap-4 py-4 text-start"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span data-shared="title" className={cn(
          'display self-start text-[17px] leading-snug transition-colors duration-[var(--dur-fast)]',
          soldOut ? 'text-muted' : '[@media(hover:hover)]:group-hover:text-brand',
        )}>
          {product.name}
        </span>
        {product.short_description ? (
          <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{product.short_description}</span>
        ) : null}
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Price value={product.price} locale={data.locale} decimals={data.settings.show_price_decimals}
            className={cn('text-[15px]', soldOut ? 'font-medium text-muted line-through decoration-1' : 'text-brand')} />
          {soldOut ? (
            <span key="sold-out" className={cn('rounded-full bg-danger-bg px-2 py-0.5 text-[12px] font-medium text-danger', availabilityChanged && 'animate-swap')}>
              {t.menu.soldOut}
            </span>
          ) : featured ? (
            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[12px] font-medium text-brand">{t.menu.featured}</span>
          ) : null}
          {product.labels.slice(0, 3).map((key) => {
            const label = data.labels[key];
            if (!label) return null;
            const Icon = iconFor(label.icon);
            return (
              <span key={key} title={label.name} className="inline-flex items-center gap-1 text-[12px] text-muted">
                <Icon className="size-3.5 text-brand" strokeWidth={1.75} aria-hidden />
                <span className="sr-only sm:not-sr-only">{label.name}</span>
              </span>
            );
          })}
        </span>
      </span>
      {media ? (
        <span data-shared="image" {...hold} className="relative size-20 shrink-0 select-none overflow-hidden rounded-[12px] [-webkit-touch-callout:none]">
          <MenuImage media={media} locale={data.locale} sizes="80px" priority={priority} dimmed={soldOut}
            className="absolute inset-0" fallbackAlt={product.name} />
          {media.type === 'video' ? (
            <span className="absolute bottom-1.5 start-1.5 grid size-6 place-items-center rounded-full bg-brand-deep/70 text-white" aria-hidden>
              <Play className="size-3 fill-current" />
            </span>
          ) : null}
        </span>
      ) : (
        <span aria-hidden className={cn('grid size-20 shrink-0 place-items-center rounded-[12px] bg-brand', soldOut && 'opacity-60')}>
          <Monogram className="h-9 w-auto opacity-45" />
        </span>
      )}
    </button>
  );
}
