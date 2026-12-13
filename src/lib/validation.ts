import * as yup from 'yup';

// Shared yup pieces (client forms and server actions use the same schemas).

/** AED amount as a string with ≤ 2 decimals, e.g. "22" or "22.50". Never a float. */
export const aedPrice = yup
  .string()
  .trim()
  .matches(/^\d{1,5}(\.\d{1,2})?$/, 'Enter a price like 22 or 22.50');

export const slug = yup
  .string()
  .trim()
  .lowercase()
  .matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens, e.g. bas-mall')
  .max(60, 'Keep it under 60 characters');

export const httpsUrl = yup
  .string()
  .trim()
  .matches(/^https:\/\/[^\s]+$/, { message: 'Enter a full link starting with https://', excludeEmptyString: true });

const GOOGLE_HOSTS = /^https:\/\/(g\.page|maps\.app\.goo\.gl|goo\.gl|www\.google\.[a-z.]+|google\.[a-z.]+|maps\.google\.[a-z.]+|search\.google\.com)\//i;

/** Google review / Maps links only (maison-app-security §4). */
export const googleUrl = yup
  .string()
  .trim()
  .test('google', 'Paste the link from Google Maps or Google Business Profile', (v) => !v || GOOGLE_HOSTS.test(v));

export const optionalText = (max: number) => yup.string().trim().max(max, `Keep it under ${max} characters`);

/** Turns "" into null for optional DB columns. */
export const emptyToNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/** Slug from an English name. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
