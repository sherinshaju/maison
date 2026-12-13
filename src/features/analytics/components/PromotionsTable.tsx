import { Table } from '@/components/admin/Display';
import type { AnalyticsReport } from '../report';

const nf = new Intl.NumberFormat('en-GB');

/** Offer and banner views (banners also count taps). */
export function PromotionsTable({ rows }: { rows: AnalyticsReport['promotions'] }) {
  if (!rows.length) return <p className="rounded-[var(--radius-card)] border border-dashed border-line py-8 text-center text-[13px] text-muted">No offer or banner views in this period.</p>;
  return (
    <Table>
      <thead>
        <tr><th scope="col">Offer or banner</th><th scope="col">Type</th><th scope="col" className="text-end">Views</th><th scope="col" className="text-end">Taps</th></tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr key={`${p.kind}-${p.id}`}>
            <td className="font-medium">{p.title}</td>
            <td className="text-muted">{p.kind === 'offer' ? 'Offer' : 'Banner'}</td>
            <td className="tabular text-end">{nf.format(p.views)}</td>
            <td className="tabular text-end">{p.kind === 'banner' ? nf.format(p.clicks) : <span className="text-muted" title="Offers aren’t tappable">—</span>}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
