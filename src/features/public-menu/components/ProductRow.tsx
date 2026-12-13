'use client';

import { Play } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import type { MenuProduct } from '../types';
import { MenuImage } from './MenuImage';
import { Price } from './Price';
import { useMenu } from './MenuProvider';

/** One product, menu-style: photo at the start, name and description, price at the end. */
export function ProductRow({ product, priority, showFeatured = true }: { product: MenuProduct; priority?: boolean; showFeatured?: boolean }) {
  const { data, t, open } = useMenu();
  const soldOut = !product.is_available;
  const media = product.media[0];

  return (
    <button
      type="button"
      onClick={() => open('product', product.id)}
      aria-label={`${product.name}${soldOut ? `, ${t.menu.soldOut}` : ''}. ${t.menu.viewDetails}`}
      className={cn(
        'press group flex w-full items-stretch gap-3.5 rounded-[var(--radius-card)] border border-line bg-surface p-2.5 text-start',
        'transition-[border-color] duration-[var(--dur-fast)] [@media(hover:hover)]:hover:border-gold/60',
      )}
    >
      <div className="relative size-[88px] shrink-0 sm:size-24">
        <MenuImage media={media} locale={data.locale} sizes="96px" priority={priority} dimmed={soldOut}
          className="absolute inset-0 rounded-[12px]" fallbackAlt={product.name} />
        {media?.type === 'video' ? (
          <span className="absolute bottom-1.5 start-1.5 grid size-6 place-items-center rounded-full bg-brand-deep/70 text-white" aria-hidden>
            <Play className="size-3 fill-current" />
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className={cn('font-sans text-[15px] font-semibold leading-snug', soldOut && 'text-muted')}>{product.name}</h3>
          <Price value={product.price} locale={data.locale} decimals={data.settings.show_price_decimals}
            className={cn('pt-px text-[15px]', soldOut ? 'text-muted line-through decoration-1' : 'text-brand')} />
        </div>
        {product.short_description ? (
          <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">{product.short_description}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          {soldOut ? (
            <span className="rounded-full bg-danger-bg px-2 py-0.5 text-[12px] font-medium text-danger">{t.menu.soldOut}</span>
          ) : product.is_featured && showFeatured ? (
            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[12px] font-medium text-brand">{t.menu.featured}</span>
          ) : null}
          {product.labels.slice(0, 3).map((key) => {
            const label = data.labels[key];
            if (!label) return null;
            const Icon = iconFor(label.icon);
            return (
              <span key={key} title={label.name} className="inline-flex items-center gap-1 text-[12px] text-muted">
                <Icon className="size-3.5 text-gold" strokeWidth={1.75} aria-hidden />
                <span className="sr-only sm:not-sr-only">{label.name}</span>
              </span>
            );
          })}
        </div>
      </div>
    </button>
  );
}
