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
