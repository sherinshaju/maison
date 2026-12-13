import { describe, expect, it } from 'vitest';
import { keyFromName } from './keys';
import { menuSettingSchema, termSchema } from './schemas';

describe('keyFromName', () => {
  it('makes lowercase keys with underscores', () => {
    expect(keyFromName('Gluten-free')).toBe('gluten_free');
    expect(keyFromName('Tree nuts')).toBe('tree_nuts');
    expect(keyFromName('  Dairy  Free! ')).toBe('dairy_free');
  });
  it('drops accents and digits (the database allows a–z and _ only)', () => {
    expect(keyFromName('Crème brûlée')).toBe('creme_brulee');
    expect(keyFromName('Omega 3 rich')).toBe('omega_rich');
  });
  it('is empty when the name has no Latin letters', () => {
    expect(keyFromName('حلال')).toBe('');
    expect(keyFromName('123')).toBe('');
  });
});

describe('settings schemas', () => {
  it('accepts only known settings', async () => {
    await expect(menuSettingSchema.validate({ key: 'show_sold_out', value: false })).resolves.toBeTruthy();
    await expect(menuSettingSchema.validate({ key: 'is_admin', value: true })).rejects.toThrow();
  });
  it('requires an icon for labels but not allergens', async () => {
    await expect(termSchema.validate({ kind: 'label', name_en: 'Vegan', name_ar: 'نباتي صرف', icon: 'not-an-icon' })).rejects.toThrow('Choose an icon');
    await expect(termSchema.validate({ kind: 'allergen', name_en: 'Sesame', name_ar: 'السمسم' })).resolves.toBeTruthy();
  });
  it('requires both names', async () => {
    await expect(termSchema.validate({ kind: 'allergen', name_en: 'Sesame', name_ar: ' ' })).rejects.toThrow('Enter the Arabic name');
  });
});
