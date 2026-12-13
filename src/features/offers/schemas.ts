import * as yup from 'yup';
import { optionalText } from '@/lib/validation';

// Shared by the offer form (client) and the saveOffer action (server).

export const OFFER_TYPES = ['percentage', 'fixed_amount', 'bogo', 'combo', 'special_menu', 'festive', 'announcement', 'custom'] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

export const OFFER_TYPE_LABELS: Record<OfferType, string> = {
  percentage: 'Percentage off',
  fixed_amount: 'Amount off (AED)',
  bogo: 'Buy one, get one',
  combo: 'Combo or meal deal',
  special_menu: 'Special menu',
  festive: 'Festive promotion',
  announcement: 'Announcement (text only)',
  custom: 'Other (write your own)',
};

export const PUBLISH_STATUSES = ['draft', 'active', 'inactive'] as const;
export const SCOPES = ['global', 'branch'] as const;

/** "YYYY-MM-DDTHH:mm" from <input type="datetime-local">, read as Dubai time. */
const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export const startField = yup.string().trim().required('Choose when it starts').matches(LOCAL_DATETIME, { message: 'Choose a date and time', excludeEmptyString: true });

export const endField = yup
  .string()
  .trim()
  .default('')
  .matches(LOCAL_DATETIME, { message: 'Choose a date and time', excludeEmptyString: true })
  // Same fixed format, so string order is time order.
  .test('after-start', 'The end must be after the start', function (end) {
    const start = this.parent.start_at as string | undefined;
    return !end || !start || end > start;
  });

export const scopeField = yup.mixed<(typeof SCOPES)[number]>().oneOf([...SCOPES]).required();

export const branchIdsField = yup
  .array(yup.string().uuid().required())
  .default([])
  .max(50)
  .when('scope', {
    is: 'branch',
    then: (s) => s.min(1, 'Choose at least one branch'),
  });

/** Arabic title is needed once any other Arabic text is filled (title is NOT NULL per locale). */
export function arabicTitle(otherFields: string[], max = 120) {
  return optionalText(max).default('').test('ar-title', 'Add the Arabic title too, or clear the Arabic text', function (v) {
    if (v && v.trim()) return true;
    return !otherFields.some((f) => String(this.parent[f] ?? '').trim());
  });
}

export const offerSchema = yup.object({
  id: yup.string().uuid().optional(),
  offer_type: yup.mixed<OfferType>().oneOf([...OFFER_TYPES], 'Choose an offer type').required('Choose an offer type'),
  custom_type_label: optionalText(40).default('').when('offer_type', {
    is: 'custom',
    then: (s) => s.required('Name the offer type, e.g. Happy hour'),
  }),
  title_en: yup.string().trim().required('Enter the English title').max(120, 'Keep it under 120 characters'),
  title_ar: arabicTitle(['short_description_ar', 'description_ar', 'terms_ar']),
  short_description_en: optionalText(200).default(''),
  short_description_ar: optionalText(200).default(''),
  description_en: optionalText(2000).default(''),
  description_ar: optionalText(2000).default(''),
  terms_en: optionalText(2000).default(''),
  terms_ar: optionalText(2000).default(''),
  media_id: yup.string().uuid().nullable().default(null),
  start_at: startField,
  end_at: endField,
  status: yup.mixed<(typeof PUBLISH_STATUSES)[number]>().oneOf([...PUBLISH_STATUSES]).required(),
  scope: scopeField,
  branch_ids: branchIdsField,
  display_priority: yup
    .number()
    .typeError('Enter a whole number')
    .integer('Enter a whole number')
    .min(-999, 'Use a number from -999 to 999')
    .max(999, 'Use a number from -999 to 999')
    .default(0),
  product_ids: yup.array(yup.string().uuid().required()).default([]).max(200, 'Link up to 200 products'),
});

export type OfferForm = yup.InferType<typeof offerSchema>;
