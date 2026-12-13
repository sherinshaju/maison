import { describe, expect, it } from 'vitest';
import type { OfferForm } from '../schemas';
import type { OfferRow } from '../types';
import { buildOfferPayload } from './payload';
import { defaultTargets, offerFormDefaults, uploadFolder } from './formDefaults';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const P = '44444444-4444-4444-8444-444444444444';

const form: OfferForm = {
  offer_type: 'custom', custom_type_label: ' Happy hour ',
  title_en: ' Iced coffee hour ', title_ar: '', short_description_en: 'Weekdays 2–5 pm', short_description_ar: '',
  description_en: '', description_ar: '', terms_en: 'Same size.', terms_ar: '',
  media_id: null, start_at: '2026-12-13T09:30', end_at: '2026-12-20T23:00', status: 'active',
  scope: 'branch', branch_ids: [A, A, B], display_priority: 5, product_ids: [P, P],
};

describe('buildOfferPayload', () => {
  it('maps form values to rows with Dubai time stored as UTC', () => {
    const p = buildOfferPayload(form);
    expect(p.row).toEqual({
      offer_type: 'custom', custom_type_label: 'Happy hour', media_id: null,
      start_at: '2026-12-13T05:30:00.000Z', end_at: '2026-12-20T19:00:00.000Z',
      status: 'active', scope: 'branch', display_priority: 5,
    });
    expect(p.branchIds).toEqual([A, B]);
    expect(p.productIds).toEqual([P]);
  });
  it('writes English only (and drops Arabic) when there is no Arabic title', () => {
    const p = buildOfferPayload(form);
    expect(p.translations).toEqual([{ locale: 'en', title: 'Iced coffee hour', short_description: 'Weekdays 2–5 pm', description: null, terms: 'Same size.' }]);
    expect(p.dropArabic).toBe(true);
  });
  it('adds the Arabic row when it has a title', () => {
    const p = buildOfferPayload({ ...form, title_ar: 'ساعة القهوة', terms_ar: 'نفس الحجم' });
    expect(p.translations[1]).toEqual({ locale: 'ar', title: 'ساعة القهوة', short_description: null, description: null, terms: 'نفس الحجم' });
    expect(p.dropArabic).toBe(false);
  });
  it('clears the custom label for standard types and keeps no end date', () => {
    const p = buildOfferPayload({ ...form, offer_type: 'bogo', end_at: '' });
    expect(p.row.custom_type_label).toBeNull();
    expect(p.row.end_at).toBeNull();
  });
});

describe('form defaults', () => {
  const globalAccess = { canGlobal: true, canBranch: true, userBranchIds: [A, B] };
  const managerAccess = { canGlobal: false, canBranch: true, userBranchIds: [A] };
  it('new content goes everywhere for global managers, to their branch for branch managers', () => {
    expect(defaultTargets(globalAccess)).toEqual({ scope: 'global', branch_ids: [] });
    expect(defaultTargets(managerAccess)).toEqual({ scope: 'branch', branch_ids: [A] });
    expect(defaultTargets({ ...managerAccess, userBranchIds: [A, B] })).toEqual({ scope: 'branch', branch_ids: [] });
  });
  it('branch-only users upload into their branch folder', () => {
    expect(uploadFolder(globalAccess)).toBeUndefined();
    expect(uploadFolder(managerAccess)).toBe(`branches/${A}`);
  });
  it('starts a new offer as a draft from now', () => {
    const d = offerFormDefaults(null, globalAccess, new Date('2026-12-13T05:30:00Z'));
    expect(d.start_at).toBe('2026-12-13T09:30');
    expect(d.status).toBe('draft');
  });
  it('round-trips a saved offer into the form', () => {
    const row: OfferRow = {
      id: P, offer_type: 'bogo', custom_type_label: null, media: null,
      start_at: '2026-12-13T05:30:00.000Z', end_at: null, status: 'active', scope: 'global', display_priority: 2,
      branchIds: [B], productIds: [P], updated_at: '2026-12-13T05:30:00.000Z',
      en: { title: 'BOGO', short_description: null, description: null, terms: 'T' }, ar: null,
    };
    const d = offerFormDefaults(row, globalAccess);
    expect(d).toMatchObject({ id: P, start_at: '2026-12-13T09:30', end_at: '', branch_ids: [B], product_ids: [P], terms_en: 'T', title_ar: '' });
  });
});
