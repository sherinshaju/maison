import { describe, expect, it } from 'vitest';
import { filterPromos, liveState, windowLabel } from './filter';
import { sortBanners, sortOffers } from './order';

const NOW = new Date('2026-12-13T08:00:00Z').getTime();
const rows = [
  { id: 'a', status: 'active' as const, start_at: '2026-12-01T00:00:00Z', end_at: null, scope: 'global' as const, search: 'Iced coffee hour' },
  { id: 'b', status: 'active' as const, start_at: '2026-12-20T00:00:00Z', end_at: null, scope: 'branch' as const, search: 'Festive menu' },
  { id: 'c', status: 'active' as const, start_at: '2026-11-01T00:00:00Z', end_at: '2026-12-01T00:00:00Z', scope: 'global' as const, search: 'National Day' },
  { id: 'd', status: 'draft' as const, start_at: '2026-12-01T00:00:00Z', end_at: null, scope: 'branch' as const, search: 'Draft one' },
  { id: 'e', status: 'inactive' as const, start_at: '2026-12-01T00:00:00Z', end_at: null, scope: 'global' as const, search: 'Off' },
];

describe('live state', () => {
  it('derives Live / Scheduled / Expired / Draft / Inactive', () => {
    expect(rows.map((r) => liveState(r.status, r.start_at, r.end_at, NOW))).toEqual(['active', 'scheduled', 'expired', 'draft', 'inactive']);
  });
  it('treats the exact end time as expired', () => {
    expect(liveState('active', '2026-12-01T00:00:00Z', '2026-12-13T08:00:00Z', NOW)).toBe('expired');
  });
});

describe('filterPromos', () => {
  it('filters by live status, scope and search', () => {
    expect(filterPromos(rows, { status: 'active', scope: 'all', query: '' }, NOW).map((r) => r.id)).toEqual(['a']);
    expect(filterPromos(rows, { status: 'all', scope: 'branch', query: '' }, NOW).map((r) => r.id)).toEqual(['b', 'd']);
    expect(filterPromos(rows, { status: 'all', scope: 'all', query: ' COFFEE ' }, NOW).map((r) => r.id)).toEqual(['a']);
  });
});

describe('windowLabel', () => {
  it('shows Dubai time and open-ended windows', () => {
    expect(windowLabel('2026-12-13T05:30:00Z', null)).toMatch(/^From 13 Dec 2026, 9:30/);
    expect(windowLabel('2026-12-13T05:30:00Z', '2026-12-14T05:30:00Z')).toContain('14 Dec 2026');
  });
});

describe('ordering (plan D13)', () => {
  it('offers: priority desc, then start desc, then id', () => {
    const list = [
      { id: 'x', display_priority: 1, start_at: '2026-12-01T00:00:00Z' },
      { id: 'y', display_priority: 5, start_at: '2026-12-01T00:00:00Z' },
      { id: 'b', display_priority: 1, start_at: '2026-12-05T00:00:00Z' },
      { id: 'a', display_priority: 1, start_at: '2026-12-05T00:00:00Z' },
    ];
    expect(sortOffers(list).map((o) => o.id)).toEqual(['y', 'a', 'b', 'x']);
  });
  it('banners: order asc, then start desc', () => {
    const list = [
      { id: 'x', display_order: 20, start_at: '2026-12-01T00:00:00Z' },
      { id: 'y', display_order: 10, start_at: '2026-12-01T00:00:00Z' },
      { id: 'z', display_order: 10, start_at: '2026-12-09T00:00:00Z' },
    ];
    expect(sortBanners(list).map((b) => b.id)).toEqual(['z', 'y', 'x']);
  });
});
