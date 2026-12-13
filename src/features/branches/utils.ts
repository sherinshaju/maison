import { emptyToNull } from '@/lib/validation';
import { CONTACT_KEYS, type BranchFormValues, type ContactKey } from './schemas';
import type { BranchRecord } from './types';

/**
 * Keeps only the contact fields that were actually sent (undefined = unchanged).
 * Everything else (name, slug, code, status, image) is dropped for contact-only users.
 */
export function pickContactFields(input: Record<string, unknown>): Partial<Record<ContactKey, string>> {
  const out: Partial<Record<ContactKey, string>> = {};
  for (const key of CONTACT_KEYS) {
    const v = input[key];
    if (typeof v === 'string') out[key] = v;
    else if (v === null) out[key] = '';
  }
  return out;
}

const BRANCH_COLUMN_KEYS = ['phone', 'email', 'google_maps_url', 'google_review_url'] as const;

/** Contact columns on `branches` from a (partial) contact update. */
export function contactColumns(values: Partial<Record<ContactKey, string>>): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const key of BRANCH_COLUMN_KEYS) if (key in values) out[key] = emptyToNull(values[key]);
  return out;
}

/** Translation fields from a (partial) contact update, per locale. Empty object = nothing to change. */
export function contactTranslations(values: Partial<Record<ContactKey, string>>) {
  const pick = (locale: 'en' | 'ar') => {
    const out: { address?: string | null; opening_hours?: string | null } = {};
    if (`address_${locale}` in values) out.address = emptyToNull(values[`address_${locale}`]);
    if (`opening_hours_${locale}` in values) out.opening_hours = emptyToNull(values[`opening_hours_${locale}`]);
    return out;
  };
  return { en: pick('en'), ar: pick('ar') };
}

/** Every `branches` column the full form writes (branches.manage). */
export function branchColumns(v: BranchFormValues) {
  return {
    slug: v.slug,
    code: v.code,
    status: v.status,
    image_media_id: v.image_media_id ?? null,
    phone: emptyToNull(v.phone),
    email: emptyToNull(v.email),
    google_maps_url: emptyToNull(v.google_maps_url),
    google_review_url: emptyToNull(v.google_review_url),
  };
}

/** branch_translations rows. Arabic is only stored when it has a name (the column is NOT NULL). */
export function translationRows(branchId: string, v: BranchFormValues) {
  const en = { branch_id: branchId, locale: 'en' as const, name: v.name_en.trim(), address: emptyToNull(v.address_en), opening_hours: emptyToNull(v.opening_hours_en) };
  const arName = emptyToNull(v.name_ar);
  const ar = arName ? { branch_id: branchId, locale: 'ar' as const, name: arName, address: emptyToNull(v.address_ar), opening_hours: emptyToNull(v.opening_hours_ar) } : null;
  return { en, ar };
}

export const emptyBranchValues: BranchFormValues = {
  name_en: '', name_ar: '', slug: '', code: '', status: 'active', image_media_id: null,
  phone: '', email: '', google_maps_url: '', google_review_url: '',
  address_en: '', address_ar: '', opening_hours_en: '', opening_hours_ar: '',
};

export function branchToFormValues(b: BranchRecord): BranchFormValues {
  return {
    name_en: b.nameEn, name_ar: b.nameAr ?? '', slug: b.slug, code: b.code, status: b.status,
    image_media_id: b.image?.id ?? null,
    phone: b.phone ?? '', email: b.email ?? '', google_maps_url: b.googleMapsUrl ?? '', google_review_url: b.googleReviewUrl ?? '',
    address_en: b.addressEn ?? '', address_ar: b.addressAr ?? '', opening_hours_en: b.hoursEn ?? '', opening_hours_ar: b.hoursAr ?? '',
  };
}

/** Which form field a unique-constraint error (23505) belongs to, so the form can show it in place. */
export function uniqueViolationField(err: unknown): 'slug' | 'code' | null {
  const e = (err ?? {}) as { code?: string; message?: string; details?: string };
  if (e.code !== '23505') return null;
  const text = `${e.message ?? ''} ${e.details ?? ''}`;
  if (/code/i.test(text)) return 'code';
  if (/slug/i.test(text)) return 'slug';
  return null;
}

/** Short code suggestion from the English name: "BAS Mall" → "BASMALL" (max 8). */
export function suggestCode(name: string): string {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

/** Case-insensitive search over name (EN/AR), code and slug. */
export function matchesBranch(b: Pick<BranchRecord, 'nameEn' | 'nameAr' | 'code' | 'slug'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [b.nameEn, b.nameAr ?? '', b.code, b.slug].some((s) => s.toLowerCase().includes(q));
}
