import { emptyToNull } from '@/lib/validation';
import { fromDubaiInput, toDubaiInput } from '@/lib/format/date';
import { defaultTargets, uniqueIds, type PromoAccess } from '@/features/offers';
import type { BannerForm } from '../schemas';
import type { BannerRow, BannerText } from '../types';

export type BannerPayload = {
  row: {
    media_id: string;
    click_url: string | null;
    start_at: string;
    end_at: string | null;
    status: BannerForm['status'];
    scope: BannerForm['scope'];
  };
  branchIds: string[];
  translations: ({ locale: 'en' | 'ar' } & BannerText)[];
  dropArabic: boolean;
};

/** Validated form values → database rows (dates read as Dubai time, stored UTC). */
export function buildBannerPayload(data: BannerForm): BannerPayload {
  const start = fromDubaiInput(data.start_at);
  if (!start || !data.media_id) throw new Error('banner needs media and a start');
  const translations: BannerPayload['translations'] = [{
    locale: 'en',
    title: data.title_en.trim(),
    headline: emptyToNull(data.headline_en),
    subline: emptyToNull(data.subline_en),
    cta_label: emptyToNull(data.cta_label_en),
  }];
  const titleAr = emptyToNull(data.title_ar);
  if (titleAr) {
    translations.push({
      locale: 'ar', title: titleAr,
      headline: emptyToNull(data.headline_ar), subline: emptyToNull(data.subline_ar), cta_label: emptyToNull(data.cta_label_ar),
    });
  }
  return {
    row: {
      media_id: data.media_id,
      click_url: emptyToNull(data.click_url),
      start_at: start,
      end_at: data.end_at ? fromDubaiInput(data.end_at) : null,
      status: data.status,
      scope: data.scope,
    },
    branchIds: uniqueIds(data.branch_ids),
    translations,
    dropArabic: !titleAr,
  };
}

export function bannerFormDefaults(row: BannerRow | null, access: PromoAccess, now: Date = new Date()): BannerForm {
  if (!row) {
    return {
      media_id: null, click_url: '', title_en: '', title_ar: '', headline_en: '', headline_ar: '', subline_en: '', subline_ar: '',
      cta_label_en: '', cta_label_ar: '', start_at: toDubaiInput(now.toISOString()), end_at: '', status: 'draft', ...defaultTargets(access),
    };
  }
  return {
    id: row.id,
    media_id: row.media?.id ?? null,
    click_url: row.click_url ?? '',
    title_en: row.en.title,
    title_ar: row.ar?.title ?? '',
    headline_en: row.en.headline ?? '',
    headline_ar: row.ar?.headline ?? '',
    subline_en: row.en.subline ?? '',
    subline_ar: row.ar?.subline ?? '',
    cta_label_en: row.en.cta_label ?? '',
    cta_label_ar: row.ar?.cta_label ?? '',
    start_at: toDubaiInput(row.start_at),
    end_at: toDubaiInput(row.end_at),
    status: row.status,
    scope: row.scope,
    branch_ids: row.branchIds,
  };
}
