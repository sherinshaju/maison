import { describe, expect, it } from 'vitest';
import { dubaiDay, eachDay, fillDays, rangeLabel, resolveRange } from './range';

// 13 Dec 2026, 22:30 UTC = 14 Dec 02:30 in Dubai.
const lateNightUtc = new Date('2026-12-13T22:30:00Z');
const noonUtc = new Date('2026-12-13T08:00:00Z');

describe('dubaiDay', () => {
  it('uses the Dubai calendar date, not UTC', () => {
    expect(dubaiDay(lateNightUtc)).toBe('2026-12-14');
    expect(dubaiDay(noonUtc)).toBe('2026-12-13');
  });
});

describe('resolveRange presets', () => {
  it('last 7 days ends today in Dubai and starts at Dubai midnight', () => {
    const r = resolveRange({ range: '7' }, lateNightUtc);
    expect(r).toMatchObject({ preset: '7', from: '2026-12-08', to: '2026-12-14', days: 7 });
    expect(r.fromIso).toBe('2026-12-07T20:00:00.000Z');
    expect(r.toIso).toBe('2026-12-14T20:00:00.000Z');
  });
  it('supports 30 and 90 days', () => {
    expect(resolveRange({ range: '30' }, noonUtc)).toMatchObject({ from: '2026-11-14', to: '2026-12-13', days: 30 });
    expect(resolveRange({ range: '90' }, noonUtc)).toMatchObject({ from: '2026-09-15', days: 90 });
  });
  it('falls back to 30 days for unknown values', () => {
    expect(resolveRange({ range: '365' }, noonUtc).preset).toBe('30');
    expect(resolveRange({}, noonUtc).preset).toBe('30');
    expect(resolveRange({ range: 'custom', from: 'nope', to: '2026-12-01' }, noonUtc).preset).toBe('30');
  });
});

describe('resolveRange custom', () => {
  it('keeps valid dates and makes the end exclusive', () => {
    const r = resolveRange({ range: 'custom', from: '2026-12-01', to: '2026-12-05' }, noonUtc);
    expect(r).toMatchObject({ preset: 'custom', from: '2026-12-01', to: '2026-12-05', days: 5 });
    expect(r.toIso).toBe('2026-12-05T20:00:00.000Z');
  });
  it('swaps reversed dates', () => {
    expect(resolveRange({ range: 'custom', from: '2026-12-05', to: '2026-12-01' }, noonUtc)).toMatchObject({ from: '2026-12-01', to: '2026-12-05' });
  });
  it('never ends after today', () => {
    expect(resolveRange({ range: 'custom', from: '2026-12-10', to: '2027-01-10' }, noonUtc).to).toBe('2026-12-13');
  });
  it('caps the span at one year', () => {
    expect(resolveRange({ range: 'custom', from: '2020-01-01', to: '2026-12-13' }, noonUtc)).toMatchObject({ days: 366, from: '2025-12-13' });
  });
  it('rejects impossible dates', () => {
    expect(resolveRange({ range: 'custom', from: '2026-02-30', to: '2026-03-02' }, noonUtc).preset).toBe('30');
  });
  it('labels ranges plainly', () => {
    expect(rangeLabel(resolveRange({ range: '7' }, noonUtc))).toBe('Last 7 days');
    expect(rangeLabel(resolveRange({ range: 'custom', from: '2026-12-01', to: '2026-12-05' }, noonUtc))).toBe('1 Dec – 5 Dec 2026');
  });
});

describe('days', () => {
  it('lists each day across month ends', () => {
    expect(eachDay('2026-11-29', '2026-12-02')).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
  });
  it('fills missing days with zero', () => {
    expect(fillDays([{ day: '2026-12-02', opens: 4 }], '2026-12-01', '2026-12-03')).toEqual([
      { day: '2026-12-01', opens: 0 }, { day: '2026-12-02', opens: 4 }, { day: '2026-12-03', opens: 0 },
    ]);
  });
});
