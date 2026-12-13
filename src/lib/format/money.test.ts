import { describe, expect, it } from 'vitest';
import { filsToDecimal, formatAED, toFils } from './money';

describe('toFils (maison-menu-engine §2: never floats)', () => {
  it.each([
    ['22', 2200], ['22.5', 2250], ['22.50', 2250], ['0.1', 10], [22, 2200], [22.5, 2250], ['99999.99', 9999999],
  ])('parses %s', (input, fils) => expect(toFils(input)).toBe(fils));

  it('keeps cents exact where floats drift', () => {
    expect(toFils(0.1) + toFils(0.2)).toBe(toFils('0.30'));
  });

  it.each(['', 'abc', '22.555', '-1', '1e3'])('rejects %j', (bad) => expect(() => toFils(bad)).toThrow());
});

describe('filsToDecimal', () => {
  it.each([[2250, '22.50'], [5, '0.05'], [2200, '22.00']])('%i → %s', (f, s) => expect(filsToDecimal(f)).toBe(s));
});

describe('formatAED', () => {
  it('hides .00 by default and shows real fractions', () => {
    expect(formatAED('22')).toMatch(/AED\s?22$/);
    expect(formatAED('22.5')).toMatch(/AED\s?22\.50$/);
  });
  it('always shows decimals when the setting asks', () => {
    expect(formatAED('22', { decimals: 'always' })).toMatch(/22\.00/);
  });
  it('uses Western digits in Arabic', () => {
    expect(formatAED('24', { locale: 'ar' })).toMatch(/24/);
  });
});
