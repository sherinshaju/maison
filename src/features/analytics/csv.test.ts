import { describe, expect, it } from 'vitest';
import { escapeCsv, fileSafe, toCsv } from './csv';
import { buildReport, reportTable } from './report';
import { resolveRange } from './range';

describe('escapeCsv', () => {
  it('leaves plain values alone', () => {
    expect(escapeCsv('Cappuccino')).toBe('Cappuccino');
    expect(escapeCsv(42)).toBe('42');
    expect(escapeCsv(null)).toBe('');
    expect(escapeCsv(undefined)).toBe('');
  });
  it('quotes commas, quotes and line breaks', () => {
    expect(escapeCsv('Tea, mint')).toBe('"Tea, mint"');
    expect(escapeCsv('The "best" latte')).toBe('"The ""best"" latte"');
    expect(escapeCsv('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(escapeCsv('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(escapeCsv('+971')).toBe("'+971");
    expect(escapeCsv('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsv('-5')).toBe("'-5");
  });
  it('keeps Arabic text', () => {
    expect(escapeCsv('كنافة')).toBe('كنافة');
  });
});

describe('toCsv', () => {
  it('adds a BOM, header and CRLF rows', () => {
    expect(toCsv(['Product', 'Views'], [['Kunafa, cheese', 3]])).toBe('﻿Product,Views\r\n"Kunafa, cheese",3\r\n');
  });
  it('makes safe file names', () => {
    expect(fileSafe('BAS Mall / Abu Dhabi')).toBe('bas-mall-abu-dhabi');
    expect(fileSafe('مول')).toBe('all');
  });
});

describe('reports', () => {
  const range = resolveRange({ range: 'custom', from: '2026-12-01', to: '2026-12-03' }, new Date('2026-12-13T08:00:00Z'));
  const names = {
    branches: new Map([['b1', 'BAS Mall']]), products: new Map([['p1', 'Kunafa']]), categories: new Map(),
    offers: new Map([['o1', 'Festive set']]), banners: new Map(),
  };
  const report = buildReport({
    scans: 3, opens: '5', product_views: 2, review_clicks: 0,
    by_branch: [{ branch_id: 'b1', scans: 5 }], by_day: [{ day: '2026-12-02', opens: 5 }],
    top_products: [{ product_id: 'p1', views: 2 }, { product_id: 'gone', views: 1 }], top_categories: [],
    devices: { mobile: 4, desktop: 1 }, promotions: [{ kind: 'offer', id: 'o1', views: 2, clicks: 0 }],
  }, names, range);

  it('resolves names and fills days', () => {
    expect(report.totals.opens).toBe(5);
    expect(report.byDay.map((d) => d.opens)).toEqual([0, 5, 0]);
    expect(report.topProducts.map((p) => p.name)).toEqual(['Kunafa', 'Removed product']);
    expect(report.devices.map((d) => [d.label, d.share])).toEqual([['Phone', 0.8], ['Computer', 0.2]]);
    expect(report.promotions[0].title).toBe('Festive set');
    expect(report.isEmpty).toBe(false);
  });
  it('builds CSV tables', () => {
    expect(reportTable(report, 'by_branch')).toEqual({ headers: ['Branch', 'Menu opens'], rows: [['BAS Mall', 5]] });
    expect(reportTable(report, 'by_day').rows).toHaveLength(3);
  });
  it('treats a null payload as empty', () => {
    expect(buildReport(null, names, range).isEmpty).toBe(true);
  });
});
