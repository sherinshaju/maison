import { formatAED } from '@/lib/format/money';
import { cn } from '@/components/ui/cn';
import type { Locale } from '@/i18n/config';

type Props = { value: number | string; locale: Locale; decimals: boolean; className?: string };

/** Effective branch price (maison-menu-engine §2). Wrapped in <bdi> for mixed-direction text. */
export function Price({ value, locale, decimals, className }: Props) {
  return (
    <bdi className={cn('tabular whitespace-nowrap font-semibold', className)}>
      {formatAED(value, { locale, decimals: decimals ? 'always' : 'auto' })}
    </bdi>
  );
}
