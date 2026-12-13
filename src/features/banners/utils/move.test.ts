import { describe, expect, it } from 'vitest';
import { nextDisplayOrder, planMove } from './move';

const at = '2026-12-01T00:00:00Z';

describe('planMove', () => {
  const list = [
    { id: 'a', display_order: 10, start_at: at },
    { id: 'b', display_order: 20, start_at: at },
    { id: 'c', display_order: 30, start_at: at },
  ];
  it('swaps two neighbours with distinct orders', () => {
    expect(planMove(list, 'b', 'up')).toEqual([{ id: 'b', display_order: 10 }, { id: 'a', display_order: 20 }]);
    expect(planMove(list, 'b', 'down')).toEqual([{ id: 'b', display_order: 30 }, { id: 'c', display_order: 20 }]);
  });
  it('does nothing at the edges or for unknown ids', () => {
    expect(planMove(list, 'a', 'up')).toEqual([]);
    expect(planMove(list, 'c', 'down')).toEqual([]);
    expect(planMove(list, 'zzz', 'up')).toEqual([]);
  });
  it('renumbers when orders tie, changing only rows that move', () => {
    const tied = [
      { id: 'a', display_order: 0, start_at: '2026-12-03T00:00:00Z' },
      { id: 'b', display_order: 0, start_at: '2026-12-02T00:00:00Z' },
      { id: 'c', display_order: 30, start_at: at },
    ];
    expect(planMove(tied, 'b', 'up')).toEqual([{ id: 'b', display_order: 10 }, { id: 'a', display_order: 20 }]);
  });
  it('renumbers when another banner shares one of the values', () => {
    const shared = [
      { id: 'a', display_order: 10, start_at: '2026-12-03T00:00:00Z' },
      { id: 'b', display_order: 10, start_at: '2026-12-02T00:00:00Z' },
      { id: 'c', display_order: 20, start_at: at },
    ];
    const updates = planMove(shared, 'c', 'up');
    const result = new Map(shared.map((s) => [s.id, s.display_order]));
    for (const u of updates) result.set(u.id, u.display_order);
    expect([...result.entries()].sort((x, y) => x[1] - y[1]).map(([id]) => id)).toEqual(['a', 'c', 'b']);
  });
});

describe('nextDisplayOrder', () => {
  it('puts new banners last', () => {
    expect(nextDisplayOrder([])).toBe(10);
    expect(nextDisplayOrder([{ display_order: 10 }, { display_order: 40 }])).toBe(50);
  });
});
