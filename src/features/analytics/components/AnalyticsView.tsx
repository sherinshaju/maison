import { BarChart3, BookOpen, Download, Eye, QrCode, Star } from 'lucide-react';
import { EmptyState, Panel, StatCard } from '@/components/admin/Display';
import { buttonClass } from '@/components/ui/Button';
import type { DateRange } from '../range';
import { rangeLabel } from '../range';
import type { AnalyticsReport, ReportKind } from '../report';
import { DayChart } from './DayChart';
import { DeviceSplit } from './DeviceSplit';
import { PromotionsTable } from './PromotionsTable';
import { RankedBars } from './RankedBars';

type Props = { report: AnalyticsReport; range: DateRange; branchId: string | null; branchName: string };

const nf = new Intl.NumberFormat('en-GB');

function exportHref(kind: ReportKind, range: DateRange, branchId: string | null) {
  const q = new URLSearchParams({ report: kind, from: range.from, to: range.to });
  if (branchId) q.set('branch', branchId);
  return `/api/admin/analytics/export?${q.toString()}`;
}

function ExportLink({ kind, what, range, branchId }: { kind: ReportKind; what: string; range: DateRange; branchId: string | null }) {
  return (
    <a href={exportHref(kind, range, branchId)} download aria-label={`Download ${what} as a CSV file`} className={buttonClass('secondary', 'sm')}>
      <Download className="size-4" aria-hidden />CSV
    </a>
  );
}

/** Analytics for one period and scope (spec §14). Server-rendered; no client JS beyond the filters. */
export function AnalyticsView({ report, range, branchId, branchName }: Props) {
  const scope = `${rangeLabel(range)} · ${branchName}`;
  if (report.isEmpty) {
    return (
      <EmptyState icon={BarChart3} title="No menu visits yet"
        body={`Nothing was recorded for ${scope}. Numbers appear here as soon as guests scan a QR code or open a branch menu.`} />
    );
  }
  const { totals } = report;
  return (
    <div className="space-y-5">
      <p className="text-[13px] text-muted" aria-live="polite">Showing <span className="font-medium text-ink">{scope}</span> (UAE time)</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={QrCode} label="QR scans" value={nf.format(totals.scans)} hint="Menu opened from a QR code" emphasis />
        <StatCard icon={BookOpen} label="Menu opens" value={nf.format(totals.opens)} hint="QR codes and shared links" />
        <StatCard icon={Eye} label="Product views" value={nf.format(totals.productViews)} hint="Guests opened a product" />
        <StatCard icon={Star} label="Review clicks" value={nf.format(totals.reviewClicks)} hint="Tapped “Review us on Google”" />
      </div>

      <Panel title="Menu opens by day" actions={<ExportLink kind="by_day" what="menu opens by day" range={range} branchId={branchId} />}>
        <DayChart data={report.byDay} />
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Menu opens by branch" actions={<ExportLink kind="by_branch" what="menu opens by branch" range={range} branchId={branchId} />}>
          <RankedBars items={report.byBranch} unit="menu opens" empty="No branch visits in this period." />
        </Panel>
        <Panel title="Devices">
          <DeviceSplit devices={report.devices} />
        </Panel>
        <Panel title="Most viewed products" actions={<ExportLink kind="top_products" what="most viewed products" range={range} branchId={branchId} />}>
          <RankedBars items={report.topProducts} unit="views" empty="No product views in this period." />
        </Panel>
        <Panel title="Most viewed categories">
          <RankedBars items={report.topCategories} unit="views" empty="No category views in this period." />
        </Panel>
      </div>

      <section aria-labelledby="promo-heading" className="space-y-3">
        <h2 id="promo-heading" className="text-[20px]">Offers and banners</h2>
        <PromotionsTable rows={report.promotions} />
      </section>
    </div>
  );
}
