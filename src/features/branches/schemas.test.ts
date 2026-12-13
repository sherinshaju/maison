import { describe, expect, it } from 'vitest';
import { branchSchema, contactSchema, linksSchema } from './schemas';
import { emptyBranchValues } from './utils';

const valid = { ...emptyBranchValues, name_en: 'Galleria', slug: 'galleria', code: 'gal' };

describe('branchSchema', () => {
  it('accepts a minimal branch and uppercases the code', async () => {
    const out = await branchSchema.validate(valid);
    expect(out.code).toBe('GAL');
    expect(out.status).toBe('active');
  });

  it('requires the English name, link and code', async () => {
    await expect(branchSchema.validate({ ...valid, name_en: ' ' })).rejects.toThrow('Enter the branch name');
    await expect(branchSchema.validate({ ...valid, slug: '' })).rejects.toThrow(/link name/);
    await expect(branchSchema.validate({ ...valid, code: '' })).rejects.toThrow();
  });

  it('rejects bad codes', async () => {
    await expect(branchSchema.validate({ ...valid, code: 'G' })).rejects.toThrow(/2 to 8/);
    await expect(branchSchema.validate({ ...valid, code: 'GALLERIA1' })).rejects.toThrow(/2 to 8/);
    await expect(branchSchema.validate({ ...valid, code: 'GA-1' })).rejects.toThrow(/2 to 8/);
  });

  it('rejects reserved and malformed slugs', async () => {
    await expect(branchSchema.validate({ ...valid, slug: 'admin' })).rejects.toThrow(/reserved/);
    await expect(branchSchema.validate({ ...valid, slug: 'bas mall' })).rejects.toThrow(/lowercase/);
    expect((await branchSchema.validate({ ...valid, slug: 'BAS-Mall' })).slug).toBe('bas-mall');
  });

  it('needs the Arabic name before Arabic address or hours', async () => {
    await expect(branchSchema.validate({ ...valid, address_ar: 'دبي' })).rejects.toThrow(/Arabic name/);
    await expect(branchSchema.validate({ ...valid, address_ar: 'دبي', name_ar: 'غاليريا' })).resolves.toBeTruthy();
  });

  it('only accepts Google links for Maps and reviews', async () => {
    await expect(branchSchema.validate({ ...valid, google_review_url: 'https://evil.example.com/review' })).rejects.toThrow(/Google/);
    await expect(branchSchema.validate({ ...valid, google_review_url: 'http://g.page/r/abc/review' })).rejects.toThrow(/Google/);
    await expect(branchSchema.validate({ ...valid, google_maps_url: 'https://maps.app.goo.gl/abc' })).resolves.toBeTruthy();
  });

  it('validates phone and email when given', async () => {
    await expect(branchSchema.validate({ ...valid, phone: 'call us' })).rejects.toThrow(/phone/);
    await expect(branchSchema.validate({ ...valid, phone: '+971 4 123 4567' })).resolves.toBeTruthy();
    await expect(branchSchema.validate({ ...valid, email: 'nope' })).rejects.toThrow(/email/);
  });
});

describe('contactSchema', () => {
  it('allows a partial update', async () => {
    await expect(contactSchema.validate({ phone: '+971 50 123 4567' })).resolves.toBeTruthy();
    await expect(contactSchema.validate({})).resolves.toBeTruthy();
  });

  it('strips non-contact fields', async () => {
    const out = await contactSchema.validate({ phone: '', slug: 'x', status: 'inactive' }, { stripUnknown: true });
    expect(out).not.toHaveProperty('slug');
    expect(out).not.toHaveProperty('status');
  });
});

describe('linksSchema', () => {
  it('accepts empty links and rejects non-Google ones', async () => {
    await expect(linksSchema.validate({ google_review_url: '', google_maps_url: '' })).resolves.toBeTruthy();
    await expect(linksSchema.validate({ google_review_url: 'https://example.com' })).rejects.toThrow(/Google/);
  });
});
