import type { Ranked } from '../report';

const nf = new Intl.NumberFormat('en-GB');

/** Horizontal bars with the name and number written out (readable without colour). */
export function RankedBars({ items, unit, empty }: { items: Ranked[]; unit: string; empty: string }) {
  if (!items.length) return <p className="py-6 text-center text-[13px] text-muted">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="space-y-3">
      {items.map((item, idx) => (
        <li key={item.id}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate font-medium">{item.name}</span>
            <span className="tabular shrink-0 text-muted">
              {nf.format(item.value)} <span className="sr-only">{unit}</span>
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-muted" aria-hidden>
            <div className={idx === 0 ? 'h-full rounded-full bg-gold' : 'h-full rounded-full bg-brand'} style={{ width: `${Math.max((item.value / max) * 100, 1.5)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
