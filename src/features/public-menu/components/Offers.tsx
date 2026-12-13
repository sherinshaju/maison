'use client';

import { useEffect, useRef } from 'react';
import { CalendarClock, Tag } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { formatDate } from '@/lib/format/date';
import { MenuImage } from './MenuImage';
import { Price } from './Price';
import { useMenu } from './MenuProvider';

/** Horizontal row of current offers. Display-only: they never change prices (spec §8.3). */
export function OffersRow() {
  const { data, t, open, track } = useMenu();
  const rowRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) track({ event_type: 'offer_view', offer_id: (e.target as HTMLElement).dataset.offer });
      }),
      { threshold: 0.7 },
    );
    Array.from(el.children).forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [track, data.offers]);

  if (!data.offers.length) return null;
  return (
    <section aria-labelledby="menu-offers" className="mx-auto max-w-6xl pt-8">
      <h2 id="menu-offers" className="px-4 text-[24px] sm:px-6">{t.menu.offers}</h2>
      <ul ref={rowRef} className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:scroll-px-6 sm:px-6">
        {data.offers.map((o) => (
          <li key={o.id} data-offer={o.id} className="w-[84%] max-w-[420px] shrink-0 snap-start sm:w-[46%]">
            <button
              type="button"
              onClick={() => open('offer', o.id)}
              className="press relative flex h-full min-h-[148px] w-full flex-col items-start overflow-hidden rounded-[var(--radius-card)] bg-brand p-5 text-start text-brand-contrast"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 px-2.5 py-1 text-[12px] font-medium text-gold">
                <Tag className="size-3.5" aria-hidden />
                {o.custom_type_label || t.offerTypes[o.type]}
              </span>
              <span className="mt-3 font-display text-[24px] font-semibold leading-tight">{o.title}</span>
              {o.short_description ? <span className="mt-1 line-clamp-2 text-[14px] text-brand-contrast/80">{o.short_description}</span> : null}
              <span className="mt-auto pt-3 text-[13px] font-medium text-gold underline underline-offset-4">{t.menu.terms}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OfferSheet() {
  const { data, t, sheet, close, open } = useMenu();
  const offer = sheet?.kind === 'offer' ? data.offers.find((o) => o.id === sheet.id) : undefined;
  const included = offer ? data.products.filter((p) => offer.product_ids.includes(p.id)) : [];

  return (
    <Sheet
      open={Boolean(offer)}
      onOpenChange={(o) => !o && close()}
      title={offer?.title ?? t.menu.termsTitle}
      description={offer ? offer.custom_type_label || t.offerTypes[offer.type] : undefined}
      closeLabel={t.menu.close}
      dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
    >
      {offer ? (
        <div className="space-y-5 px-5 pt-4">
          {offer.media ? <MenuImage media={offer.media} locale={data.locale} sizes="576px" className="aspect-[16/9] rounded-[var(--radius-control)]" /> : null}
          {offer.description ? <p className="text-[15px] leading-relaxed">{offer.description}</p> : null}
          {offer.end_at ? (
            <p className="flex items-center gap-2 text-muted">
              <CalendarClock className="size-4" aria-hidden /> {t.menu.endsOn} {formatDate(offer.end_at, data.locale)}
            </p>
          ) : null}
          {included.length ? (
            <div>
              <h3 className="text-[18px]">{t.menu.included}</h3>
              <ul className="mt-2 divide-y divide-line rounded-[var(--radius-control)] border border-line">
                {included.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => open('product', p.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
                      <span className="font-medium">{p.name}</span>
                      <Price value={p.price} locale={data.locale} decimals={data.settings.show_price_decimals} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {offer.terms ? (
            <div className="rounded-[var(--radius-control)] bg-surface-muted p-4">
              <h3 className="text-[18px]">{t.menu.termsTitle}</h3>
              <p className="mt-1 whitespace-pre-line text-[14px] text-muted">{offer.terms}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </Sheet>
  );
}
