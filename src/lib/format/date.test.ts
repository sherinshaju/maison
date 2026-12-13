import { describe, expect, it } from 'vitest';
import { fromDubaiInput, toDubaiInput } from './date';

describe('Dubai time inputs (plan D9)', () => {
  it('converts Dubai local time to UTC', () => {
    expect(fromDubaiInput('2026-12-13T09:30')).toBe('2026-12-13T05:30:00.000Z');
  });
  it('round-trips', () => {
    expect(toDubaiInput('2026-12-13T05:30:00.000Z')).toBe('2026-12-13T09:30');
  });
  it('handles empty values', () => {
    expect(fromDubaiInput('')).toBeNull();
    expect(toDubaiInput(null)).toBe('');
  });
});
