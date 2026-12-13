import { emptyToNull } from '@/lib/validation';
import { fromDubaiInput } from '@/lib/format/date';
import type { OfferForm } from '../schemas';
import { uniqueIds } from './promo';

export type TranslationRow<T> = { locale: 'en' | 'ar' } & T;

type OfferText = { title: string; short_description: string | null; description: string | null; terms: string | null };

export type OfferPayload = {
  row: {
    offer_type: OfferForm['offer_type'];
    custom_type_label: string | null;
    media_id: string | null;
    start_at: string;
    end_at: string | null;
    status: OfferForm['status'];
    scope: OfferForm['scope'];
    display_priority: number;
  };
  /** Branch rows to keep; global + [] = all active branches (plan D12). */
  branchIds: string[];
  translations: TranslationRow<OfferText>[];
  /** True when the Arabic row should be removed (no Arabic title). */
  dropArabic: boolean;
  productIds: string[];
};

/** Validated form values → database rows. Dates are read as Dubai time and stored as UTC. */
export function buildOfferPayload(data: OfferForm): OfferPayload {
  const start = fromDubaiInput(data.start_at);
  if (!start) throw new Error('start_at must be a valid date');
  const translations: TranslationRow<OfferText>[] = [{
    locale: 'en',
    title: data.title_en.trim(),
    short_description: emptyToNull(data.short_description_en),
    description: emptyToNull(data.description_en),
    terms: emptyToNull(data.terms_en),
  }];
  const titleAr = emptyToNull(data.title_ar);
  if (titleAr) {
    translations.push({
      locale: 'ar',
      title: titleAr,
      short_description: emptyToNull(data.short_description_ar),
      description: emptyToNull(data.description_ar),
      terms: emptyToNull(data.terms_ar),
    });
  }
  return {
    row: {
      offer_type: data.offer_type,
      custom_type_label: data.offer_type === 'custom' ? emptyToNull(data.custom_type_label) : null,
      media_id: data.media_id ?? null,
      start_at: start,
      end_at: data.end_at ? fromDubaiInput(data.end_at) : null,
      status: data.status,
      scope: data.scope,
      display_priority: data.display_priority,
    },
    branchIds: uniqueIds(data.branch_ids),
    translations,
    dropArabic: !titleAr,
    productIds: uniqueIds(data.product_ids),
  };
}
