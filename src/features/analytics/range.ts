// Date ranges for analytics, in Dubai time (architecture plan D9). Pure — shared by the page and the CSV route.
import { BUSINESS_TZ } from '@/lib/format/date';

export const PRESETS = ['7', '30', '90'] as const;
export type Preset = (typeof PRESETS)[number] | 'custom';

export type DateRange = {
  preset: Preset;
  /** First day, Dubai calendar date "YYYY-MM-DD" (inclusive). */
  from: string;
  /** Last day, Dubai calendar date "YYYY-MM-DD" (inclusive). */
  to: string;
  /** UTC instant of Dubai midnight at the start of `from`. */
  fromIso: string;
  /** UTC instant of Dubai midnight after `to` (exclusive end for the RPC). */
  toIso: string;
  days: number;
};

export const MAX_DAYS = 366;
const DAY_MS = 86_400_000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in Dubai. */
export function dubaiDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export function isDay(value: unknown): value is string {
  return typeof value === 'string' && ISO_DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Dubai is UTC+4 all year (no daylight saving). */
export function dubaiMidnightIso(day: string): string {
  return new Date(`${day}T00:00:00+04:00`).toISOString();
}

/**
 * Turns URL params into a safe range. Unknown presets fall back to 30 days; custom ranges are
 * reordered if reversed, never end after today and are capped at MAX_DAYS.
 */
export function resolveRange(params: { range?: string | null; from?: string | null; to?: string | null }, now: Date = new Date()): DateRange {
  const today = dubaiDay(now);
  let preset: Preset;
  let from: string;
  let to: string;
  if (params.range === 'custom' && isDay(params.from) && isDay(params.to)) {
    preset = 'custom';
    [from, to] = params.from <= params.to ? [params.from, params.to] : [params.to, params.from];
    if (to > today) to = today;
    if (from > to) from = to;
    if (daysBetween(from, to) >= MAX_DAYS) from = addDays(to, -(MAX_DAYS - 1));
  } else {
    preset = (PRESETS as readonly string[]).includes(params.range ?? '') ? (params.range as Preset) : '30';
    to = today;
    from = addDays(today, -(Number(preset) - 1));
  }
  return { preset, from, to, fromIso: dubaiMidnightIso(from), toIso: dubaiMidnightIso(addDays(to, 1)), days: daysBetween(from, to) + 1 };
}

/** Every calendar day from → to inclusive. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length <= MAX_DAYS; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Fills days without events with zero so the chart has no gaps. */
export function fillDays(rows: { day: string; opens: number }[], from: string, to: string): { day: string; opens: number }[] {
  const byDay = new Map(rows.map((r) => [r.day, r.opens]));
  return eachDay(from, to).map((day) => ({ day, opens: byDay.get(day) ?? 0 }));
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayYearFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "13 Dec" for a calendar day (no time zone shift: the day is already Dubai's). */
export function shortDay(day: string): string {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}

export function rangeLabel(range: DateRange): string {
  if (range.preset !== 'custom') return `Last ${range.preset} days`;
  const a = new Date(`${range.from}T00:00:00Z`);
  const b = new Date(`${range.to}T00:00:00Z`);
  return range.from === range.to ? dayYearFormat.format(b) : `${dayFormat.format(a)} – ${dayYearFormat.format(b)}`;
}

/** Query string for links that keep the current range and branch (e.g. CSV export). */
export function rangeQuery(range: DateRange, branch: string | null, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams();
  if (range.preset === 'custom') {
    q.set('range', 'custom');
    q.set('from', range.from);
    q.set('to', range.to);
  } else q.set('range', range.preset);
  if (branch) q.set('branch', branch);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return q.toString();
}
