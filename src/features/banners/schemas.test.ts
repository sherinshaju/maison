import { describe, expect, it } from 'vitest';
import { ValidationError } from 'yup';
import { bannerSchema, type BannerForm } from './schemas';
import { bannerFormDefaults, buildBannerPayload } from './utils/payload';

const A = '11111111-1111-4111-8111-111111111111';
const M = '55555555-5555-4555-8555-555555555555';

const base: BannerForm = {
  media_id: M, click_url: '', title_en: 'Festive season', title_ar: '',
  headline_en: 'Festive menu is here', headline_ar: '', subline_en: '', subline_ar: '', cta_label_en: '', cta_label_ar: '',
  start_at: '2026-12-13T09:00', end_at: '2026-12-31T23:59', status: 'active', scope: 'global', branch_ids: [],
};

async function errorsOf(values: Partial<BannerForm>): Promise<Record<string, string>> {
  try {
    await bannerSchema.validate({ ...base, ...values }, { abortEarly: false });
    return {};
  } catch (err) {
    if (!(err instanceof ValidationError)) throw err;
    return Object.fromEntries(err.inner.map((e) => [e.path ?? '', e.message]));
  }
}

describe('bannerSchema', () => {
  it('accepts a valid banner', async () => {
    expect(await errorsOf({})).toEqual({});
  });
  it('requires media and a name', async () => {
    expect((await errorsOf({ media_id: null })).media_id).toBe('Choose a picture or video');
    expect((await errorsOf({ title_en: '' })).title_en).toBe('Enter a name for this banner');
  });
  it('only accepts https links', async () => {
    expect((await errorsOf({ click_url: 'http://example.com' })).click_url).toMatch(/https/);
    expect((await errorsOf({ click_url: 'javascript:alert(1)' })).click_url).toMatch(/https/);
    expect(await errorsOf({ click_url: 'https://msm.ae/festive' })).toEqual({});
  });
  it('checks the schedule and branch scope', async () => {
    expect((await errorsOf({ end_at: '2026-12-01T09:00' })).end_at).toBe('The end must be after the start');
    expect((await errorsOf({ scope: 'branch' })).branch_ids).toBe('Choose at least one branch');
  });
  it('asks for the Arabic name when Arabic headline is filled', async () => {
    expect((await errorsOf({ headline_ar: 'قائمة الأعياد' })).title_ar).toMatch(/Arabic title/);
  });
});

describe('buildBannerPayload', () => {
  it('maps values to rows (Dubai time → UTC, empty link → null)', () => {
    const p = buildBannerPayload({ ...base, scope: 'branch', branch_ids: [A, A] });
    expect(p.row).toEqual({
      media_id: M, click_url: null, start_at: '2026-12-13T05:00:00.000Z', end_at: '2026-12-31T19:59:00.000Z', status: 'active', scope: 'branch',
    });
    expect(p.branchIds).toEqual([A]);
    expect(p.translations).toEqual([{ locale: 'en', title: 'Festive season', headline: 'Festive menu is here', subline: null, cta_label: null }]);
    expect(p.dropArabic).toBe(true);
  });
  it('round-trips through the form defaults', () => {
    const d = bannerFormDefaults(null, { canGlobal: false, canBranch: true, userBranchIds: [A] }, new Date('2026-12-13T05:00:00Z'));
    expect(d).toMatchObject({ scope: 'branch', branch_ids: [A], start_at: '2026-12-13T09:00', status: 'draft', media_id: null });
  });
});
