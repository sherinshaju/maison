'use client';

import { useRef } from 'react';
import { Info } from 'lucide-react';
import { Monogram } from '@/components/brand/Monogram';
import { Sheet } from '@/components/ui/Sheet';
import { cn } from '@/components/ui/cn';
import { iconFor } from '@/components/ui/icons';
import { useSharedEntrance } from '../hooks/useSharedEntrance';
import type { MenuProduct } from '../types';
import { Price } from './Price';
import { ProductGallery } from './ProductGallery';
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
      hideTitle
      closeLabel={t.menu.close}
      dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
      className={product?.media.length ? 'lg:max-w-4xl' : undefined}
    >
      {product ? <ProductDetail key={product.id} product={product} origin={sheet?.origin} /> : null}
    </Sheet>
  );
}

function ProductDetail({ product, origin }: { product: MenuProduct; origin?: HTMLElement | null }) {
  const { data, t } = useMenu();
  const root = useRef<HTMLDivElement>(null);
  useSharedEntrance(root, origin);

  const hasMedia = product.media.length > 0;
  const soldOut = !product.is_available;
  const category = data.categories.find((c) => c.id === product.category_id)?.name;
  const labels = product.labels.map((key) => ({ key, label: data.labels[key] })).filter((l) => l.label);

  // The visible heading is decorative for assistive tech: the sheet is already labelled by its title.
  const heading = (
    <>
      {category ? <p className={cn('text-[13px] font-medium', hasMedia ? 'text-muted' : 'text-gold-soft')}>{category}</p> : null}
      <p aria-hidden data-shared="title" className="display mt-1 w-fit text-[28px] leading-[1.15] lg:text-[32px]">{product.name}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Price value={product.price} locale={data.locale} decimals={data.settings.show_price_decimals}
          className={cn('text-[19px]', soldOut ? 'font-medium line-through decoration-1 opacity-70' : hasMedia ? 'text-brand' : 'text-gold-soft')} />
        {soldOut ? (
          <span className="rounded-full bg-danger-bg px-2.5 py-1 text-[13px] font-medium text-danger">{t.menu.soldOut}</span>
        ) : null}
      </div>
    </>
  );

  return (
    <div ref={root} className={cn('px-3 pt-1', hasMedia && 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-7 lg:px-5')}>
      {hasMedia ? (
        <ProductGallery media={product.media} name={product.name} dimmed={soldOut} />
      ) : (
        // No photo: a green plate with the arch motif carries the name, so the sheet opens on something deliberate.
        <div className="relative overflow-hidden rounded-[16px] bg-brand px-5 pb-6 pt-14 text-brand-contrast">
          <Monogram className="pointer-events-none absolute -top-5 end-10 h-40 w-auto opacity-15" />
          <span className="pointer-events-none absolute inset-2 rounded-[10px] border border-gold/25" aria-hidden />
          <div className="relative">{heading}</div>
        </div>
      )}

      <div className="px-2 pb-2">
        {hasMedia ? <div className="pt-5 lg:pe-12 lg:pt-1">{heading}</div> : null}
        {product.description ? <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed">{product.description}</p> : null}

        {labels.length ? (
          <section className="mt-6 border-t border-line pt-5">
            <h3 className="text-[19px]">{t.menu.labels}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {labels.map(({ key, label }) => {
                const Icon = iconFor(label.icon);
                return (
                  <li key={key} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px]">
                    <Icon className="size-4 text-gold" strokeWidth={1.75} aria-hidden /> {label.name}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className="mt-6 border-t border-line pt-5">
          <h3 className="text-[19px]">{t.menu.allergens}</h3>
          {product.allergens.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {product.allergens.map((key) => (
                <li key={key} className="rounded-full bg-warning-bg px-3 py-1.5 text-[13px] font-medium text-warning">
                  {data.allergens[key] ?? key}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-muted">{t.menu.noAllergens}</p>
          )}
          <p className="mt-4 flex gap-2 text-[13px] text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
            {t.menu.allergyNote}
          </p>
        </section>
      </div>
    </div>
  );
}
