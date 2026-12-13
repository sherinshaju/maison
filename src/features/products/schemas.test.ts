import { describe, expect, it } from 'vitest';
import { productSchema } from './schemas';
import { toFormValues } from './utils';

const CAT = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const M1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
const M2 = '1f8fad5b-d9cb-469f-a165-70867728950e';

const valid = () => ({ ...toFormValues(null), name_en: 'Cappuccino', category_id: CAT, slug: 'cappuccino', base_price: '22' });

async function errorsOf(value: unknown): Promise<Record<string, string>> {
  try {
    await productSchema.validate(value, { abortEarly: false });
    return {};
  } catch (err) {
    const out: Record<string, string> = {};
    for (const e of (err as { inner: { path: string; message: string }[] }).inner) out[e.path] = e.message;
    return out;
  }
}

describe('productSchema', () => {
  it('accepts a minimal English-only draft', async () => {
    expect(await errorsOf(valid())).toEqual({});
  });

  it('requires English name, category, slug and price', async () => {
    const errors = await errorsOf({ ...valid(), name_en: ' ', category_id: '', slug: '', base_price: '' });
    expect(Object.keys(errors).sort()).toEqual(['base_price', 'category_id', 'name_en', 'slug']);
  });

  it('rejects float-looking or malformed prices', async () => {
    expect((await errorsOf({ ...valid(), base_price: '22.555' })).base_price).toBeDefined();
    expect((await errorsOf({ ...valid(), base_price: '-1' })).base_price).toBeDefined();
    expect(await errorsOf({ ...valid(), base_price: '22.50' })).toEqual({});
  });

  it('uses the shared slug rules', async () => {
    expect((await errorsOf({ ...valid(), slug: 'Flat white!' })).slug).toBeDefined();
    expect(await errorsOf({ ...valid(), slug: 'flat-white' })).toEqual({});
  });

  it('needs the Arabic name when other Arabic text is filled', async () => {
    expect((await errorsOf({ ...valid(), description_ar: 'وصف' })).name_ar).toBeDefined();
    expect(await errorsOf({ ...valid(), name_ar: 'كابتشينو', description_ar: 'وصف' })).toEqual({});
  });

  it('allows at most one main photo', async () => {
    const two = [{ media_id: M1, is_primary: true }, { media_id: M2, is_primary: true }];
    expect((await errorsOf({ ...valid(), media: two })).media).toBeDefined();
    expect(await errorsOf({ ...valid(), media: [{ media_id: M1, is_primary: true }, { media_id: M2, is_primary: false }] })).toEqual({});
  });

  it('only accepts known statuses and label keys', async () => {
    expect((await errorsOf({ ...valid(), status: 'live' })).status).toBeDefined();
    expect(Object.keys(await errorsOf({ ...valid(), dietary_labels: ['Vegan!'] }))).toContain('dietary_labels[0]');
  });
});
