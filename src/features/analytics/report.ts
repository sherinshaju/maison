// Shapes the admin_analytics() JSON (supabase/migrations/…0006_functions.sql) into what the screen and CSV need. Pure.
import type { CsvValue } from './csv';
import { fillDays, type DateRange } from './range';

export type AnalyticsRaw = {
  scans?: number | string;
  opens?: number | string;
  product_views?: number | string;
  review_clicks?: number | string;
  by_branch?: { branch_id: string; scans: number | string }[];
  by_day?: { day: string; opens: number | string }[];
  top_products?: { product_id: string; views: number | string }[];
  top_categories?: { category_id: string; views: number | string }[];
  devices?: Record<string, number | string>;
  promotions?: { kind: 'offer' | 'banner'; id: string; views: number | string; clicks: number | string }[];
};

export type Names = {
  branches: Map<string, string>;
  products: Map<string, string>;
  categories: Map<string, string>;
  offers: Map<string, string>;
  banners: Map<string, string>;
};

export type Ranked = { id: string; name: string; value: number };

export type AnalyticsReport = {
  totals: { scans: number; opens: number; productViews: number; reviewClicks: number };
  byDay: { day: string; opens: number }[];
  byBranch: Ranked[];
  topProducts: Ranked[];
  topCategories: Ranked[];
  devices: { key: string; label: string; value: number; share: number }[];
  promotions: { kind: 'offer' | 'banner'; id: string; title: string; views: number; clicks: number }[];
  isEmpty: boolean;
};

export const REPORTS = ['by_day', 'by_branch', 'top_products'] as const;
export type ReportKind = (typeof REPORTS)[number];

const n = (v: number | string | undefined | null) => {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
};

const DEVICE_LABELS: Record<string, string> = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer', unknown: 'Unknown' };
const DEVICE_ORDER = ['mobile', 'tablet', 'desktop', 'unknown'];

export function buildReport(raw: AnalyticsRaw | null, names: Names, range: DateRange): AnalyticsReport {
  const r = raw ?? {};
  const totals = { scans: n(r.scans), opens: n(r.opens), productViews: n(r.product_views), reviewClicks: n(r.review_clicks) };
  const deviceTotal = Object.values(r.devices ?? {}).reduce<number>((s, v) => s + n(v), 0);
  const devices = Object.entries(r.devices ?? {})
    .map(([key, v]) => ({ key, label: DEVICE_LABELS[key] ?? key, value: n(v), share: deviceTotal ? n(v) / deviceTotal : 0 }))
    .sort((a, b) => DEVICE_ORDER.indexOf(a.key) - DEVICE_ORDER.indexOf(b.key));

  const promotions = (r.promotions ?? [])
    .map((p) => ({
      kind: p.kind,
      id: p.id,
      title: (p.kind === 'offer' ? names.offers : names.banners).get(p.id) ?? (p.kind === 'offer' ? 'Removed offer' : 'Removed banner'),
      views: n(p.views),
      clicks: n(p.clicks),
    }))
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks);

  return {
    totals,
    byDay: fillDays((r.by_day ?? []).map((d) => ({ day: d.day, opens: n(d.opens) })), range.from, range.to),
    byBranch: (r.by_branch ?? []).map((b) => ({ id: b.branch_id, name: names.branches.get(b.branch_id) ?? 'Other branch', value: n(b.scans) })),
    topProducts: (r.top_products ?? []).map((p) => ({ id: p.product_id, name: names.products.get(p.product_id) ?? 'Removed product', value: n(p.views) })),
    topCategories: (r.top_categories ?? []).map((c) => ({ id: c.category_id, name: names.categories.get(c.category_id) ?? 'Removed category', value: n(c.views) })),
    devices,
    promotions,
    isEmpty: totals.opens === 0 && totals.productViews === 0 && totals.reviewClicks === 0 && promotions.length === 0,
  };
}

/** Header + rows for one CSV report. */
export function reportTable(report: AnalyticsReport, kind: ReportKind): { headers: string[]; rows: CsvValue[][] } {
  switch (kind) {
    case 'by_day':
      return { headers: ['Date (Dubai)', 'Menu opens'], rows: report.byDay.map((d) => [d.day, d.opens]) };
    case 'by_branch':
      return { headers: ['Branch', 'Menu opens'], rows: report.byBranch.map((b) => [b.name, b.value]) };
    case 'top_products':
      return { headers: ['Product', 'Views'], rows: report.topProducts.map((p) => [p.name, p.value]) };
  }
}
