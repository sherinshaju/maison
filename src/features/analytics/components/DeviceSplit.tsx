import { cn } from '@/components/ui/cn';
import type { AnalyticsReport } from '../report';

const SWATCH: Record<string, string> = { mobile: 'bg-brand', tablet: 'bg-gold', desktop: 'bg-gold-soft', unknown: 'bg-line' };
const pct = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 0 });
const nf = new Intl.NumberFormat('en-GB');

/** Share of menu opens by device: one stacked bar plus a written legend. */
export function DeviceSplit({ devices }: { devices: AnalyticsReport['devices'] }) {
  if (!devices.length) return <p className="py-6 text-center text-[13px] text-muted">No device data for this period.</p>;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
        {devices.map((d) => (
          <div key={d.key} className={cn('h-full', SWATCH[d.key] ?? 'bg-line')} style={{ width: `${d.share * 100}%` }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {devices.map((d) => (
          <li key={d.key} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2">
              <span className={cn('size-3 rounded-full', SWATCH[d.key] ?? 'bg-line')} aria-hidden />
              {d.label}
            </span>
            <span className="tabular text-muted"><span className="font-medium text-ink">{pct.format(d.share)}</span> · {nf.format(d.value)} opens</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
