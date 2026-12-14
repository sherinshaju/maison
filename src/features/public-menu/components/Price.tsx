'use client';

import { formatAED } from '@/lib/format/money';
import { cn } from '@/components/ui/cn';
import type { Locale } from '@/i18n/config';
import { useChangedSinceMount } from '../hooks/useChangedSinceMount';

type Props = { value: number | string; locale: Locale; decimals: boolean; className?: string };

/** Effective branch price (maison-menu-engine §2). Wrapped in <bdi> for mixed-direction text. */
export function Price({ value, locale, decimals, className }: Props) {
  // If the price changes while the menu is open, the new value fades up into place.
  const changed = useChangedSinceMount(String(value));
  return (
    <bdi key={String(value)} className={cn('tabular inline-block whitespace-nowrap font-semibold', changed && 'animate-swap', className)}>
      {formatAED(value, { locale, decimals: decimals ? 'always' : 'auto' })}
    </bdi>
  );
}
