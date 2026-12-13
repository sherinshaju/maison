import { describe, expect, it } from 'vitest';
import { ValidationError } from 'yup';
import { offerSchema, type OfferForm } from './schemas';

const A = '11111111-1111-4111-8111-111111111111';

const base: OfferForm = {
  offer_type: 'bogo', custom_type_label: '',
  title_en: 'Buy one, get one: iced coffees', title_ar: '',
  short_description_en: '', short_description_ar: '', description_en: '', description_ar: '', terms_en: '', terms_ar: '',
  media_id: null, start_at: '2026-12-13T09:00', end_at: '', status: 'active',
  scope: 'global', branch_ids: [], display_priority: 0, product_ids: [],
};

async function errorsOf(values: Partial<OfferForm>): Promise<Record<string, string>> {
  try {
    await offerSchema.validate({ ...base, ...values }, { abortEarly: false });
    return {};
  } catch (err) {
    if (!(err instanceof ValidationError)) throw err;
    return Object.fromEntries(err.inner.map((e) => [e.path ?? '', e.message]));
  }
}

describe('offerSchema', () => {
  it('accepts a minimal global offer', async () => {
    expect(await errorsOf({})).toEqual({});
  });
  it('requires the English title', async () => {
    expect((await errorsOf({ title_en: '  ' })).title_en).toBe('Enter the English title');
  });
  it('requires a label for custom types only', async () => {
    expect((await errorsOf({ offer_type: 'custom' })).custom_type_label).toMatch(/Name the offer type/);
    expect(await errorsOf({ offer_type: 'custom', custom_type_label: 'Happy hour' })).toEqual({});
  });
  it('rejects unknown offer types', async () => {
    expect((await errorsOf({ offer_type: 'free_money' as OfferForm['offer_type'] })).offer_type).toBeDefined();
  });
  it('needs the end after the start, and allows no end', async () => {
    expect((await errorsOf({ end_at: '2026-12-13T08:00' })).end_at).toBe('The end must be after the start');
    expect((await errorsOf({ end_at: '2026-12-13T09:00' })).end_at).toBe('The end must be after the start');
    expect(await errorsOf({ end_at: '2026-12-20T23:00' })).toEqual({});
  });
  it('rejects badly formed dates', async () => {
    expect((await errorsOf({ start_at: '13/12/2026' })).start_at).toBeDefined();
    expect((await errorsOf({ start_at: '' })).start_at).toBe('Choose when it starts');
  });
  it('needs at least one branch for branch scope', async () => {
    expect((await errorsOf({ scope: 'branch', branch_ids: [] })).branch_ids).toBe('Choose at least one branch');
    expect(await errorsOf({ scope: 'branch', branch_ids: [A] })).toEqual({});
  });
  it('asks for the Arabic title when other Arabic text is filled', async () => {
    expect((await errorsOf({ terms_ar: 'لا يجمع مع عروض أخرى' })).title_ar).toMatch(/Arabic title/);
    expect(await errorsOf({ terms_ar: 'لا يجمع مع عروض أخرى', title_ar: 'اشترِ واحدًا' })).toEqual({});
  });
  it('limits priority to whole numbers in range', async () => {
    expect((await errorsOf({ display_priority: 1.5 })).display_priority).toBe('Enter a whole number');
    expect((await errorsOf({ display_priority: 1000 })).display_priority).toMatch(/-999 to 999/);
    expect((await errorsOf({ display_priority: Number.NaN })).display_priority).toBe('Enter a whole number');
  });
  it('strips unknown keys (never trusts extra client fields)', async () => {
    const out = await offerSchema.validate({ ...base, base_price: '1' }, { stripUnknown: true });
    expect(out).not.toHaveProperty('base_price');
  });
});
