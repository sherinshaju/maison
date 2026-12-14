'use client';

import { Play } from 'lucide-react';
import { Monogram } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { useLongPress } from '../hooks/useLongPress';
import type { MenuProduct } from '../types';
import { MenuImage } from './MenuImage';
import { Price } from './Price';
import { useMenu } from './MenuProvider';

/**
 * A favourite: large and photo-led. Without a photo it becomes a green plate with the arch
 * motif and the description, so it reads as a choice rather than a missing image.
 */
export function FeatureCard({ product, priority }: { product: MenuProduct; priority?: boolean }) {
  const { data, t, open } = useMenu();
  const media = product.media[0];
  const hold = useLongPress(() => open('photos', product.id), Boolean(media));

  return (
    <button
      type="button"
      onClick={(e) => open('product', product.id, e.currentTarget)}
      aria-label={`${product.name}. ${t.menu.viewDetails}`}
      {...hold}
      className="press group relative block aspect-[4/5] w-full select-none overflow-hidden [-webkit-touch-callout:none] rounded-[var(--radius-card)] bg-brand text-start text-brand-contrast lg:aspect-[4/3]"
    >
      {media ? (
        <>
          <div data-shared="image" className="absolute inset-0 transition-transform duration-[var(--dur-reveal)] ease-[var(--ease-out)] motion-reduce:transform-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]">
            <MenuImage media={media} locale={data.locale} priority={priority} sizes="(min-width: 1024px) 360px, 62vw"
              className="absolute inset-0" fallbackAlt={product.name} />
          </div>
          <span className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-brand-deep via-brand-deep/70 to-transparent" aria-hidden />
          {media.type === 'video' ? (
            <span className="absolute end-3 top-3 grid size-7 place-items-center rounded-full bg-brand-deep/70" aria-hidden>
              <Play className="size-3.5 fill-current" />
            </span>
          ) : null}
        </>
      ) : (
        <>
          <Monogram className="absolute inset-x-0 top-[12%] mx-auto h-[40%] w-auto opacity-25" />
          <span className="absolute inset-2 rounded-[10px] border border-gold/25" aria-hidden />
        </>
      )}
      <span className="absolute inset-x-0 bottom-0 flex flex-col p-4 lg:p-5">
        <span data-shared="title" className="display self-start text-[20px] leading-tight lg:text-[22px]">{product.name}</span>
        {!media && product.short_description ? (
          <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-brand-contrast/75">{product.short_description}</span>
        ) : null}
        <Price value={product.price} locale={data.locale} decimals={data.settings.show_price_decimals}
          className={cn('mt-2 self-start text-[15px] text-gold-soft')} />
      </span>
    </button>
  );
}
