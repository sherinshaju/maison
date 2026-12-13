import { describe, expect, it } from 'vitest';
import { categorySchema } from './schemas';
import { buildCategoryPayload, createsCycle, descendantIds, filterCategories, parentOptions, reorderIds, toCategoryFormValues } from './utils';
import type { CategoryItem } from './types';

const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const cat = (id: string, parentId: string | null = null, over: Partial<CategoryItem> = {}): CategoryItem => ({
  id, name: id, nameAr: null, descriptionEn: null, descriptionAr: null, icon: null, parentId, status: 'active',
  displayOrder: 0, productCount: 0, image: null, ...over,
});

describe('categorySchema', () => {
  const valid = { ...toCategoryFormValues(null), name_en: 'Hot coffee' };

  it('accepts a new active category with only an English name', async () => {
    await expect(categorySchema.validate(valid)).resolves.toMatchObject({ name_en: 'Hot coffee', status: 'active' });
  });
  it('rejects unknown icons, bad ids and statuses', async () => {
    await expect(categorySchema.validate({ ...valid, icon: 'rocket' })).rejects.toThrow('Choose an icon');
    await expect(categorySchema.validate({ ...valid, parent_id: 'abc' })).rejects.toThrow();
    await expect(categorySchema.validate({ ...valid, status: 'draft' })).rejects.toThrow();
    await expect(categorySchema.validate({ ...valid, icon: 'coffee', parent_id: ID, status: 'archived' })).resolves.toBeTruthy();
  });
  it('needs the English name, and the Arabic name when an Arabic description is given', async () => {
    await expect(categorySchema.validate({ ...valid, name_en: '' })).rejects.toThrow('Enter the English name');
    await expect(categorySchema.validate({ ...valid, description_ar: 'وصف' })).rejects.toThrow('Arabic name');
  });
});

describe('category tree helpers', () => {
  const list = [cat('a'), cat('b', 'a'), cat('c', 'b'), cat('d')];
  it('finds descendants', () => {
    expect([...descendantIds(list, 'a')].sort()).toEqual(['b', 'c']);
    expect(descendantIds(list, 'd').size).toBe(0);
  });
  it('never offers itself or its descendants as a parent', () => {
    expect(parentOptions(list, 'a').map((c) => c.id)).toEqual(['d']);
    expect(parentOptions(list, null)).toHaveLength(4);
  });
  it('detects cycles', () => {
    expect(createsCycle(list, 'a', 'c')).toBe(true);
    expect(createsCycle(list, 'a', 'a')).toBe(true);
    expect(createsCycle(list, 'c', 'd')).toBe(false);
    expect(createsCycle(list, 'c', null)).toBe(false);
  });
});

describe('reorderIds', () => {
  it('moves the dragged id to the drop position', () => {
    expect(reorderIds(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
    expect(reorderIds(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
    expect(reorderIds(['a', 'b'], 'a', 'zz')).toEqual(['a', 'b']);
  });
});

describe('buildCategoryPayload / form values', () => {
  it('maps hidden to archived and blanks to null', () => {
    const p = buildCategoryPayload({ ...toCategoryFormValues(null), name_en: ' Tea ', status: 'archived' });
    expect(p.category).toEqual({ icon: null, image_media_id: null, parent_id: null, status: 'archived' });
    expect(p.translations).toEqual([{ locale: 'en', name: 'Tea', description: null }]);
    expect(p.removeArabic).toBe(true);
  });
  it('keeps Arabic when named', () => {
    const p = buildCategoryPayload({ ...toCategoryFormValues(null), name_en: 'Tea', name_ar: 'شاي', icon: 'coffee' });
    expect(p.translations[1]).toEqual({ locale: 'ar', name: 'شاي', description: null });
    expect(p.category.icon).toBe('coffee');
  });
  it('treats draft categories as hidden in the form', () => {
    expect(toCategoryFormValues(cat('x', null, { status: 'draft' })).status).toBe('archived');
  });
  it('filters by English or Arabic name', () => {
    const list = [cat('a', null, { name: 'Tea', nameAr: 'شاي' }), cat('b', null, { name: 'Cakes' })];
    expect(filterCategories(list, 'شاي').map((c) => c.id)).toEqual(['a']);
    expect(filterCategories(list, 'cak').map((c) => c.id)).toEqual(['b']);
  });
});
