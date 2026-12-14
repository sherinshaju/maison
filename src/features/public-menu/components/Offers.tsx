'use client';

import { useEffect, useRef } from 'react';
import { CalendarClock, Tag } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { formatDate } from '@/lib/format/date';
import { MenuImage } from './MenuImage';
import { SectionHeading } from './MenuSections';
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
    <section aria-labelledby="menu-offers" data-reveal="" className="mx-auto max-w-6xl pt-10 lg:pt-14">
      <div className="px-4 sm:px-6"><SectionHeading id="menu-offers">{t.menu.offers}</SectionHeading></div>
      <ul ref={rowRef} className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:scroll-px-6 sm:px-6">
        {data.offers.map((o) => (
          <li key={o.id} data-offer={o.id} className="w-[84%] max-w-[420px] shrink-0 snap-start sm:w-[46%]">
            <button
              type="button"
              onClick={() => open('offer', o.id)}
              className="press relative flex h-full min-h-[164px] w-full flex-col items-start overflow-hidden rounded-[var(--radius-card)] bg-brand p-6 text-start text-brand-contrast after:pointer-events-none after:absolute after:inset-2 after:rounded-[10px] after:border after:border-gold/30"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 px-2.5 py-1 text-[12px] font-medium text-gold-soft [&_svg]:text-gold">
                <Tag className="size-3.5" aria-hidden />
                {o.custom_type_label || t.offerTypes[o.type]}
              </span>
              <span className="display mt-3 text-[24px] leading-tight">{o.title}</span>
              {o.short_description ? <span className="mt-1 line-clamp-2 text-[14px] text-brand-contrast/80">{o.short_description}</span> : null}
              <span className="mt-auto pt-3 text-[13px] font-medium text-gold-soft underline decoration-gold underline-offset-4">{t.menu.terms}</span>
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
      hideTitle
      closeLabel={t.menu.close}
      dir={data.locale === 'ar' ? 'rtl' : 'ltr'}
    >
      {offer ? (
        <div className="px-3 pt-1">
          {/* Same green plate as the offer card that was tapped. */}
          <div className="relative overflow-hidden rounded-[16px] bg-brand px-5 pb-6 pt-14 text-brand-contrast">
            <span className="pointer-events-none absolute inset-2 rounded-[10px] border border-gold/30" aria-hidden />
            <span className="relative inline-flex items-center gap-1.5 rounded-full border border-gold/60 px-2.5 py-1 text-[12px] font-medium text-gold-soft [&_svg]:text-gold">
              <Tag className="size-3.5" aria-hidden />
              {offer.custom_type_label || t.offerTypes[offer.type]}
            </span>
            <p aria-hidden className="display relative mt-3 text-[28px] leading-[1.15]">{offer.title}</p>
            {offer.end_at ? (
              <p className="relative mt-3 flex items-center gap-2 text-[13px] text-brand-contrast/80">
                <CalendarClock className="size-4 text-gold" aria-hidden /> {t.menu.endsOn} {formatDate(offer.end_at, data.locale)}
              </p>
            ) : null}
          </div>
          <div className="space-y-6 px-2 pb-2 pt-5">
            {offer.media ? <MenuImage media={offer.media} locale={data.locale} sizes="576px" className="aspect-[16/9] rounded-[var(--radius-control)]" /> : null}
            {offer.description ? <p className="max-w-[60ch] text-[15px] leading-relaxed">{offer.description}</p> : null}
            {included.length ? (
              <section className="border-t border-line pt-5">
                <h3 className="text-[19px]">{t.menu.included}</h3>
                <ul className="mt-1 divide-y divide-line">
                  {included.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => open('product', p.id)} className="press flex min-h-12 w-full items-center justify-between gap-3 py-3 text-start">
                        <span className="display text-[17px]">{p.name}</span>
                        <Price value={p.price} locale={data.locale} decimals={data.settings.show_price_decimals} className="text-brand" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {offer.terms ? (
              <section className="border-t border-line pt-5">
                <h3 className="text-[19px]">{t.menu.termsTitle}</h3>
                <p className="mt-1.5 whitespace-pre-line text-[14px] text-muted">{offer.terms}</p>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
