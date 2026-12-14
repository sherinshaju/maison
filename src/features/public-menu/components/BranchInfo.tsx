'use client';

import { Clock, MapPin, Navigation, Phone, Star } from 'lucide-react';
import { BrandLockup } from '@/components/brand/Monogram';
import { buttonClass } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { useMenu } from './MenuProvider';

function BranchDetails() {
  const { data, t, track } = useMenu();
  const b = data.branch;
  return (
    <div className="space-y-4">
      {b.address ? (
        <p className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
          <span><span className="sr-only">{t.menu.address}: </span>{b.address}</span></p>
      ) : null}
      {b.opening_hours ? (
        <p className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
          <span><span className="sr-only">{t.menu.hours}: </span>{b.opening_hours}</span></p>
      ) : null}
      <div className="flex flex-wrap gap-2 pt-1">
        {b.phone ? (
          <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`} className={buttonClass('secondary', 'md')}><Phone className="size-4" aria-hidden />{t.menu.call}</a>
        ) : null}
        {b.maps_url ? (
          <a href={b.maps_url} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'md')}>
            <Navigation className="size-4" aria-hidden />{t.menu.directions}
          </a>
        ) : null}
        {b.review_url ? (
          <a href={b.review_url} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md')}
            onClick={() => track({ event_type: 'review_click' })}>
            <Star className="size-4 text-gold" aria-hidden />{t.menu.reviewCta}
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function BranchSheet() {
  const { data, t, sheet, close } = useMenu();
  return (
    <Sheet open={sheet?.kind === 'branch'} onOpenChange={(o) => !o && close()} title={data.branch.name}
      description={t.menu.branchInfo} closeLabel={t.menu.close} dir={data.locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="mx-5 mt-3 border-t border-line pt-5 text-[15px]"><BranchDetails /></div>
    </Sheet>
  );
}

/** "Enjoyed your visit?" card → the branch's Google review page (spec §11). */
export function ReviewCard() {
  const { data, t, track } = useMenu();
  if (!data.branch.review_url) return null;
  return (
    <section data-reveal="" className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:pt-16">
      <div className="flex flex-col items-start gap-4 rounded-[var(--radius-card)] border border-gold/40 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex gap-0.5 text-gold" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-[18px] fill-current" />)}
          </div>
          <h2 className="mt-2 text-[26px]">{t.menu.reviewTitle}</h2>
          <p className="text-muted">{t.menu.reviewBody}</p>
        </div>
        <a href={data.branch.review_url} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'lg', 'w-full justify-center sm:w-auto')}
          onClick={() => track({ event_type: 'review_click' })}>
          {t.menu.reviewCta}
        </a>
      </div>
    </section>
  );
}

export function MenuFooter() {
  const { data, t } = useMenu();
  return (
    <footer className="on-dark mt-12 bg-brand text-brand-contrast lg:mt-16">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <div>
          <h2 className="text-[22px] text-brand-contrast">{data.branch.name}</h2>
          <div className="mt-3 text-brand-contrast/85 [&_a]:border-white/15 [&_a]:bg-white/5 [&_a]:text-brand-contrast [&_svg]:text-gold">
            <BranchDetails />
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-6 sm:items-end">
          <BrandLockup name={t.brand.name} tagline={t.brand.tagline} size="sm" />
          <div className="text-center text-[13px] text-brand-contrast/70 sm:text-end">
            <p>{t.menu.pricesNote}</p>
            <a href={data.locale === 'ar' ? '/ar/privacy' : '/privacy'} className="inline-flex min-h-11 items-center underline underline-offset-4">{t.menu.privacy}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
