import { describe, expect, it } from 'vitest';
import {
  branchColumns, contactColumns, contactTranslations, emptyBranchValues, matchesBranch, pickContactFields,
  suggestCode, translationRows, uniqueViolationField,
} from './utils';

describe('pickContactFields', () => {
  it('keeps only contact fields that were sent', () => {
    const out = pickContactFields({ phone: '+971', name_en: 'X', slug: 'x', code: 'X', status: 'inactive', image_media_id: 'abc', address_en: 'Dubai' });
    expect(out).toEqual({ phone: '+971', address_en: 'Dubai' });
  });

  it('treats null as clearing and ignores undefined', () => {
    expect(pickContactFields({ email: null, phone: undefined })).toEqual({ email: '' });
  });
});

describe('contactColumns / contactTranslations', () => {
  it('maps contact fields to branch columns, empty → null', () => {
    expect(contactColumns({ phone: ' ', google_review_url: 'https://g.page/r/a/review', address_en: 'x' }))
      .toEqual({ phone: null, google_review_url: 'https://g.page/r/a/review' });
  });

  it('splits translation fields per locale', () => {
    expect(contactTranslations({ address_en: 'Mall', opening_hours_ar: '' })).toEqual({
      en: { address: 'Mall' },
      ar: { opening_hours: null },
    });
    expect(contactTranslations({ phone: '1' })).toEqual({ en: {}, ar: {} });
  });
});

describe('branchColumns / translationRows', () => {
  const v = { ...emptyBranchValues, name_en: ' Galleria ', slug: 'galleria', code: 'GAL', email: '' };

  it('writes nulls for empty optional columns', () => {
    expect(branchColumns(v)).toMatchObject({ slug: 'galleria', code: 'GAL', email: null, phone: null, image_media_id: null });
  });

  it('only creates an Arabic row when there is an Arabic name', () => {
    expect(translationRows('b1', v).ar).toBeNull();
    expect(translationRows('b1', v).en).toEqual({ branch_id: 'b1', locale: 'en', name: 'Galleria', address: null, opening_hours: null });
    expect(translationRows('b1', { ...v, name_ar: 'غاليريا', address_ar: 'دبي' }).ar)
      .toEqual({ branch_id: 'b1', locale: 'ar', name: 'غاليريا', address: 'دبي', opening_hours: null });
  });
});

describe('uniqueViolationField', () => {
  it('finds which unique column clashed', () => {
    expect(uniqueViolationField({ code: '23505', message: 'duplicate key value violates unique constraint "branches_code_key"' })).toBe('code');
    expect(uniqueViolationField({ code: '23505', message: 'duplicate key value violates unique constraint "branches_slug_key"' })).toBe('slug');
    expect(uniqueViolationField({ code: '23514' })).toBeNull();
    expect(uniqueViolationField(null)).toBeNull();
  });
});

describe('suggestCode / matchesBranch', () => {
  it('suggests an uppercase code of at most 8 characters', () => {
    expect(suggestCode('BAS Mall')).toBe('BASMALL');
    expect(suggestCode('Reem Hospital')).toBe('REEMHOSP');
  });

  it('matches name, Arabic name, code and slug', () => {
    const b = { nameEn: 'BAS Mall', nameAr: 'باس مول', code: 'BAS', slug: 'bas-mall' };
    expect(matchesBranch(b, 'mall')).toBe(true);
    expect(matchesBranch(b, 'باس')).toBe(true);
    expect(matchesBranch(b, 'bas-')).toBe(true);
    expect(matchesBranch(b, 'galleria')).toBe(false);
    expect(matchesBranch(b, '  ')).toBe(true);
  });
});
