import { cn } from '@/components/ui/cn';

/**
 * The MSM monogram (client logo file `public/brand/msm-monogram.png`, 876 × 1004), drawn as a mask
 * so it takes the text colour: gold by default, any opacity or tint the screen needs. Used on every
 * screen (menu header, product plates, admin sidebar, sign-in), so swapping the file updates all of them.
 */
export function Monogram({ className, title }: { className?: string; title?: string }) {
  return (
    <span
      className={cn('msm-logo inline-block aspect-[876/1004] shrink-0 bg-current text-gold', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    />
  );
}

type LockupProps = { name: string; tagline?: string; className?: string; size?: 'sm' | 'md' | 'lg' };

/** Monogram + wordmark with thin gold rules, as in MSM's header. */
export function BrandLockup({ name, tagline, className, size = 'md' }: LockupProps) {
  const word = size === 'lg' ? 'text-[25px] sm:text-[30px]' : size === 'md' ? 'text-[21px]' : 'text-[17px]';
  return (
    <div className={cn('flex flex-col items-center text-center', className)}>
      <Monogram className={size === 'sm' ? 'h-7 w-6' : 'h-9 w-8'} />
      <div className="mt-1.5 flex w-full items-center justify-center gap-3">
        <span className="gold-rule hidden flex-1 sm:block" aria-hidden />
        <span translate="no" className={cn('display leading-none text-brand-contrast', word)}>
          {name}
        </span>
        <span className="gold-rule hidden flex-1 sm:block" aria-hidden />
      </div>
      {tagline ? <span className="mt-2 text-[13px] text-gold-soft">{tagline}</span> : null}
    </div>
  );
}
