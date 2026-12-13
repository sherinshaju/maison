import { cn } from '@/components/ui/cn';
import { shortDay } from '../range';

type Props = { data: { day: string; opens: number }[] };

const nf = new Intl.NumberFormat('en-GB');

/**
 * Menu opens per day as CSS bars (brand green, the busiest day in gold). Every bar carries its own label;
 * the visually hidden table gives screen readers the same numbers.
 */
export function DayChart({ data }: Props) {
  const max = Math.max(1, ...data.map((d) => d.opens));
  const peak = data.reduce((best, d) => (d.opens > best.opens ? d : best), data[0] ?? { day: '', opens: 0 });
  const showValues = data.length <= 31;
  const tickEvery = data.length <= 14 ? 1 : data.length <= 31 ? 3 : data.length <= 92 ? 7 : 30;
  const total = data.reduce((s, d) => s + d.opens, 0);

  return (
    <figure className="m-0">
      <div className="overflow-x-auto pb-1" aria-hidden>
        <div className="flex h-56 items-end gap-[3px]" style={{ minWidth: `${Math.max(data.length * (showValues ? 22 : 8), 280)}px` }}>
          {data.map((d, i) => {
            const isPeak = d.opens > 0 && d.day === peak.day;
            return (
              <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${shortDay(d.day)}: ${nf.format(d.opens)} opens`}>
                {showValues ? (
                  <span className={cn('tabular mb-1 text-[11px] leading-none', isPeak ? 'font-semibold text-ink' : 'text-muted')}>
                    {d.opens ? nf.format(d.opens) : ''}
                  </span>
                ) : null}
                <div
                  className={cn('w-full rounded-t-[3px]', isPeak ? 'bg-gold' : 'bg-brand', d.opens === 0 && 'bg-line')}
                  style={{ height: d.opens ? `${Math.max((d.opens / max) * 100, 2)}%` : '2px' }}
                />
                <span className="mt-1.5 h-4 whitespace-nowrap text-[11px] leading-none text-muted">
                  {i % tickEvery === 0 || i === data.length - 1 ? shortDay(d.day) : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <figcaption className="mt-2 text-[12px] text-muted">
        {nf.format(total)} opens in total{peak.opens > 0 ? <> · busiest day <span className="font-medium text-ink">{shortDay(peak.day)}</span> ({nf.format(peak.opens)}), shown in gold</> : null}
      </figcaption>
      <table className="sr-only">
        <caption>Menu opens by day (Dubai time)</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Menu opens</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.day}><th scope="row">{shortDay(d.day)}</th><td>{d.opens}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
