import { describe, expect, it } from 'vitest';
import fixture from '../../../../test/fixtures/menu-fixture.json';
import type { MenuData } from '../types';
import { buildSearchIndex, normalizeSearch, searchProducts } from './search';

const en = fixture.en as unknown as MenuData;
const ar = fixture.ar as unknown as MenuData;
const names = (data: MenuData, q: string) => searchProducts(buildSearchIndex(data), q).map((p) => p.name);

describe('S4.6 menu search — normalizeSearch', () => {
  it('folds case, accents and punctuation', () => {
    expect(normalizeSearch('  Açaí-Bowl! ')).toBe('acai bowl');
  });
  it('folds Arabic letter variants and removes diacritics', () => {
    expect(normalizeSearch('أُمّ عليّ')).toBe('ام علي');
    expect(normalizeSearch('كنافة')).toBe(normalizeSearch('كنافه'));
    expect(normalizeSearch('آيس')).toBe('ايس');
  });
});

describe('S4.6 menu search — searchProducts', () => {
  it('Given an empty query, Then nothing is returned', () => {
    expect(names(en, '   ')).toEqual([]);
  });

  it('Given "latte", Then names starting with it come first, then other name matches', () => {
    const result = names(en, 'latte');
    expect(result[0]).toBe('Latte');
    expect(result).toEqual(expect.arrayContaining(['Iced Latte', 'Spanish Latte', 'Saffron Latte']));
  });

  it('Given several words, Then every word must match, in any order', () => {
    expect(names(en, 'latte spanish')).toEqual(expect.arrayContaining(['Spanish Latte', 'Iced Spanish Latte']));
    expect(names(en, 'latte spanish')).not.toContain('Latte');
  });

  it('Given a category name, Then that category’s products are found', () => {
    expect(names(en, 'bakery').length).toBeGreaterThan(0);
  });

  it('Given a sold-out match, Then it is listed after available ones', () => {
    const result = searchProducts(buildSearchIndex(en), 'kunafa');
    expect(result.map((p) => p.name)).toContain('Kunafa');
    const firstSold = result.findIndex((p) => !p.is_available);
    expect(result.slice(firstSold).every((p) => !p.is_available)).toBe(true);
  });

  it('Given Arabic typed without hamza or with ه for ة, Then it still matches', () => {
    expect(names(ar, 'ام علي')).toContain('أم علي');
    expect(names(ar, 'كنافه')).toContain('كنافة');
    expect(names(ar, 'ايس لاتيه')).toEqual(expect.arrayContaining(['آيس لاتيه', 'آيس سبانش لاتيه']));
  });

  it('Given nothing matches, Then the result is empty', () => {
    expect(names(en, 'pizza')).toEqual([]);
  });
});
