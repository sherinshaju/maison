import * as yup from 'yup';
import { httpsUrl, optionalText } from '@/lib/validation';
import { arabicTitle, branchIdsField, endField, PUBLISH_STATUSES, scopeField, startField } from '@/features/offers';

// Shared by the banner form (client) and the saveBanner action (server).

export const bannerSchema = yup.object({
  id: yup.string().uuid().optional(),
  // Nullable in the form (nothing picked yet) but required to save.
  media_id: yup.string().uuid('Choose a picture or video').nullable().default(null).test('required', 'Choose a picture or video', (v) => Boolean(v)),
  click_url: httpsUrl.max(500, 'Keep the link under 500 characters').default(''),
  title_en: yup.string().trim().required('Enter a name for this banner').max(120, 'Keep it under 120 characters'),
  title_ar: arabicTitle(['headline_ar', 'subline_ar', 'cta_label_ar']),
  headline_en: optionalText(80).default(''),
  headline_ar: optionalText(80).default(''),
  subline_en: optionalText(140).default(''),
  subline_ar: optionalText(140).default(''),
  cta_label_en: optionalText(30).default(''),
  cta_label_ar: optionalText(30).default(''),
  start_at: startField,
  end_at: endField,
  status: yup.mixed<(typeof PUBLISH_STATUSES)[number]>().oneOf([...PUBLISH_STATUSES]).required(),
  scope: scopeField,
  branch_ids: branchIdsField,
});

export type BannerForm = yup.InferType<typeof bannerSchema>;

export const moveSchema = yup.object({
  id: yup.string().uuid().required(),
  direction: yup.mixed<'up' | 'down'>().oneOf(['up', 'down']).required(),
});
