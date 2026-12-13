import { BrandLockup } from '@/components/brand/Monogram';
import type { Dictionary } from '@/i18n/dictionaries';

/** Same footprint as the real menu so nothing jumps when it arrives (maison-code-standards rule 10). */
export function MenuSkeleton() {
  const bar = 'relative overflow-hidden rounded-[var(--radius-tile)] bg-surface-muted after:absolute after:inset-0 after:-translate-x-full after:bg-gradient-to-r after:from-transparent after:via-white/40 after:to-transparent after:[animation:shimmer_1.4s_infinite] motion-reduce:after:hidden';
  return (
    <div aria-busy="true" aria-live="polite" className="animate-fade [animation-delay:150ms]">
      <div className="h-[168px] bg-brand sm:h-[132px]" />
      <div className={`aspect-[16/10] w-full sm:mx-auto sm:mt-5 sm:aspect-[21/8] sm:max-w-[calc(72rem-3rem)] ${bar} rounded-none sm:rounded-[var(--radius-card)]`} />
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2.5 px-4 pt-6 sm:grid-cols-5 sm:px-6 lg:grid-cols-10">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={`h-[84px] ${bar}`} />)}
      </div>
      <div className="mx-auto grid max-w-6xl gap-2.5 px-4 pt-8 sm:px-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={`h-[110px] ${bar}`} />)}
      </div>
    </div>
  );
}

export function MenuUnavailable({ t }: { t: Dictionary }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-brand px-6 text-center text-brand-contrast">
      <div className="max-w-sm">
        <BrandLockup name={t.brand.name} tagline={t.brand.tagline} size="md" />
        <h1 className="mt-10 text-[28px] text-brand-contrast">{t.menu.unavailableTitle}</h1>
        <p className="mt-2 text-brand-contrast/80">{t.menu.unavailableBody}</p>
      </div>
    </main>
  );
}
