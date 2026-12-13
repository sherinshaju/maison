'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import { mediaAlt, mediaUrl } from '@/lib/media';
import type { MenuMedia } from '../types';
import { MenuImage } from './MenuImage';
import { Price } from './Price';
import { useMenu } from './MenuProvider';

/** Product detail: gallery (photos/video), description, labels, allergens (spec §10.4). */
export function ProductSheet() {
  const { data, t, sheet, close } = useMenu();
  const product = sheet?.kind === 'product' ? data.products.find((p) => p.id === sheet.id) : undefined;

  return (
    <Sheet
      open={Boolean(product)}
      onOpenChange={(o) => !o && close()}
      title={product?.name ?? ''}
      closeLabel={t.menu.close}
      dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
    >
      {product ? (
        <div className="px-5 pt-4">
          {product.media.length ? <Gallery media={product.media} name={product.name} /> : null}
          <div className="mt-4 flex items-baseline justify-between gap-4">
            <Price value={product.price} locale={data.locale} decimals={data.settings.show_price_decimals}
              className={cn('text-[20px]', product.is_available ? 'text-brand' : 'text-muted line-through')} />
            {!product.is_available ? (
              <span className="rounded-full bg-danger-bg px-2.5 py-1 text-[13px] font-medium text-danger">{t.menu.soldOut}</span>
            ) : null}
          </div>
          {product.description ? <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed">{product.description}</p> : null}

          {product.labels.length ? (
            <div className="mt-5">
              <h3 className="text-[17px]">{t.menu.labels}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {product.labels.map((key) => {
                  const label = data.labels[key];
                  if (!label) return null;
                  const Icon = iconFor(label.icon);
                  return (
                    <li key={key} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px]">
                      <Icon className="size-4 text-gold" strokeWidth={1.75} aria-hidden /> {label.name}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          <div className="mt-5">
            <h3 className="text-[17px]">{t.menu.allergens}</h3>
            {product.allergens.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {product.allergens.map((key) => (
                  <li key={key} className="rounded-full bg-warning-bg px-3 py-1.5 text-[13px] font-medium text-warning">
                    {data.allergens[key] ?? key}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-muted">{t.menu.noAllergens}</p>
            )}
          </div>
          <p className="mt-5 flex gap-2 rounded-[var(--radius-control)] bg-surface-muted p-3.5 text-[13px] text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
            {t.menu.allergyNote}
          </p>
        </div>
      ) : null}
    </Sheet>
  );
}

function Gallery({ media, name }: { media: MenuMedia[]; name: string }) {
  const { data, t } = useMenu();
  const [index, setIndex] = useState(0);
  return (
    <div>
      <div
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[var(--radius-control)]"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
        }}
      >
        {media.map((m, i) =>
          m.type === 'video' ? (
            <VideoSlide key={m.id} media={m} label={`${t.menu.playVideo}: ${name}`} />
          ) : (
            <MenuImage key={m.id} media={m} locale={data.locale} sizes="(min-width: 640px) 536px, 92vw" priority={i === 0}
              className="aspect-[4/3] w-full shrink-0 snap-start" fallbackAlt={name} />
          ),
        )}
      </div>
      {media.length > 1 ? (
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
          {media.map((m, i) => (
            <span key={m.id} className={cn('h-1.5 w-1.5 rounded-full bg-line transition-[transform,background-color] duration-[var(--dur-base)]',
              i === index && 'scale-x-[2.4] bg-gold')} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function VideoSlide({ media, label }: { media: MenuMedia; label: string }) {
  const { data } = useMenu();
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(media);
  const poster = mediaUrl(media.poster) ?? undefined;
  if (failed || !src) {
    return <MenuImage media={media} locale={data.locale} sizes="536px" className="aspect-[4/3] w-full shrink-0 snap-start" />;
  }
  return (
    <video
      className="aspect-[4/3] w-full shrink-0 snap-start bg-surface-muted object-cover"
      src={src}
      poster={poster}
      controls
      muted
      playsInline
      preload="none"
      aria-label={mediaAlt(media, data.locale) || label}
      onError={() => setFailed(true)}
    />
  );
}
