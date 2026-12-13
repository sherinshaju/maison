import * as yup from 'yup';
import { googleUrl, optionalText, slug } from '@/lib/validation';
import type { BranchStatus } from './types';

// Shared by the branch form (client) and the branch actions (server). Spec §6, §11.

/** Words the public menu routes use; the DB check rejects them too. */
export const RESERVED_SLUGS = ['admin', 'api', 'ar', 'en', 'privacy', 'health', '_next'] as const;

export const branchCode = yup
  .string()
  .trim()
  .uppercase()
  .matches(/^[A-Z0-9]{2,8}$/, { message: 'Use 2 to 8 capital letters or numbers, e.g. GAL', excludeEmptyString: false });

const phone = yup
  .string()
  .trim()
  .matches(/^\+?[0-9][0-9 ()-]{6,19}$/, { message: 'Enter a phone number like +971 4 123 4567', excludeEmptyString: true });

const email = yup.string().trim().email('Enter an email like galleria@msm.ae').max(120, 'Keep it under 120 characters');

const link = googleUrl.max(500, 'This link is too long');

/** Columns a Branch Manager with only `branches.edit_contact` may change (mirrors private.guard_branch_update). */
export const CONTACT_KEYS = [
  'phone', 'email', 'google_maps_url', 'google_review_url',
  'address_en', 'address_ar', 'opening_hours_en', 'opening_hours_ar',
] as const;
export type ContactKey = (typeof CONTACT_KEYS)[number];

/** Partial contact update: a missing key means "leave unchanged". */
export const contactSchema = yup.object({
  phone,
  email,
  google_maps_url: link,
  google_review_url: link,
  address_en: optionalText(300),
  address_ar: optionalText(300),
  opening_hours_en: optionalText(300),
  opening_hours_ar: optionalText(300),
});
export type ContactValues = yup.InferType<typeof contactSchema>;

/** Review and Maps links only (the Reviews & branch links screen). */
export const linksSchema = yup.object({
  google_review_url: link.default(''),
  google_maps_url: link.default(''),
});
export type LinksValues = yup.InferType<typeof linksSchema>;

export const branchSchema = yup.object({
  name_en: yup.string().trim().required('Enter the branch name').max(120, 'Keep it under 120 characters'),
  name_ar: optionalText(120)
    .default('')
    .when(['address_ar', 'opening_hours_ar'], ([address, hours], s) =>
      (String(address ?? '').trim() || String(hours ?? '').trim()) ? s.required('Add the Arabic name to save the Arabic details') : s),
  slug: yup.string().trim().lowercase()
    .required('Enter the link name, e.g. galleria')
    // Shared `slug` rules, checked only once something is typed so an empty box says "Enter…".
    .test('slug', function check(value) {
      if (!value) return true;
      try {
        slug.validateSync(value);
        return true;
      } catch (err) {
        return this.createError({ message: (err as yup.ValidationError).message });
      }
    })
    .notOneOf([...RESERVED_SLUGS], 'This word is reserved. Choose another link name'),
  code: branchCode.required('Enter a short code, e.g. GAL'),
  status: yup.mixed<BranchStatus>().oneOf(['active', 'inactive']).required(),
  image_media_id: yup.string().uuid().nullable().default(null),
  phone: phone.default(''),
  email: email.default(''),
  google_maps_url: link.default(''),
  google_review_url: link.default(''),
  address_en: optionalText(300).default(''),
  address_ar: optionalText(300).default(''),
  opening_hours_en: optionalText(300).default(''),
  opening_hours_ar: optionalText(300).default(''),
});
export type BranchFormValues = yup.InferType<typeof branchSchema>;

export const branchIdSchema = yup.object({ id: yup.string().uuid().required() });

export const statusSchema = yup.object({
  id: yup.string().uuid().required(),
  status: yup.mixed<BranchStatus>().oneOf(['active', 'inactive']).required(),
});
