import { cn } from '@/components/ui/cn';

/** Placeholder MSM monogram (two linked arches, after the reference logo) until MSM's files arrive. */
export function Monogram({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 40 48"
      className={cn('text-gold', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    >
      <path d="M6 44V16a9 9 0 0 1 18 0v28" />
      <path d="M16 44V16a9 9 0 0 1 18 0v28" />
    </svg>
  );
}

type LockupProps = { name: string; tagline?: string; className?: string; size?: 'sm' | 'md' | 'lg' };

/** Monogram + wordmark with thin gold rules, as in MSM's header. */
export function BrandLockup({ name, tagline, className, size = 'md' }: LockupProps) {
  const word = size === 'lg' ? 'text-[26px] sm:text-[30px]' : size === 'md' ? 'text-[21px]' : 'text-[17px]';
  return (
    <div className={cn('flex flex-col items-center text-center', className)}>
      <Monogram className={size === 'sm' ? 'h-7 w-6' : 'h-9 w-8'} />
      <div className="mt-1.5 flex w-full items-center gap-3">
        <span className="gold-rule hidden flex-1 sm:block" aria-hidden />
        <span className={cn('font-display font-semibold leading-none tracking-[0.04em] text-brand-contrast', word)}>
          {name}
        </span>
        <span className="gold-rule hidden flex-1 sm:block" aria-hidden />
      </div>
      {tagline ? <span className="mt-1.5 font-display text-[15px] italic text-gold">{tagline}</span> : null}
    </div>
  );
}
