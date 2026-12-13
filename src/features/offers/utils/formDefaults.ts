import { toDubaiInput } from '@/lib/format/date';
import type { OfferForm } from '../schemas';
import type { OfferRow, PromoAccess } from '../types';

/** Where new content goes by default: everywhere for global managers, the user's branch otherwise. */
export function defaultTargets(access: PromoAccess): { scope: 'global' | 'branch'; branch_ids: string[] } {
  if (access.canGlobal) return { scope: 'global', branch_ids: [] };
  return { scope: 'branch', branch_ids: access.userBranchIds.length === 1 ? [access.userBranchIds[0]] : [] };
}

/** Media upload folder: the shared library, or `branches/<id>` for branch-only users. */
export function uploadFolder(access: PromoAccess): string | undefined {
  return access.canGlobal || !access.userBranchIds[0] ? undefined : `branches/${access.userBranchIds[0]}`;
}

export function offerFormDefaults(row: OfferRow | null, access: PromoAccess, now: Date = new Date()): OfferForm {
  if (!row) {
    return {
      offer_type: 'announcement', custom_type_label: '',
      title_en: '', title_ar: '', short_description_en: '', short_description_ar: '',
      description_en: '', description_ar: '', terms_en: '', terms_ar: '',
      media_id: null, start_at: toDubaiInput(now.toISOString()), end_at: '', status: 'draft',
      ...defaultTargets(access), display_priority: 0, product_ids: [],
    };
  }
  return {
    id: row.id,
    offer_type: row.offer_type,
    custom_type_label: row.custom_type_label ?? '',
    title_en: row.en.title,
    title_ar: row.ar?.title ?? '',
    short_description_en: row.en.short_description ?? '',
    short_description_ar: row.ar?.short_description ?? '',
    description_en: row.en.description ?? '',
    description_ar: row.ar?.description ?? '',
    terms_en: row.en.terms ?? '',
    terms_ar: row.ar?.terms ?? '',
    media_id: row.media?.id ?? null,
    start_at: toDubaiInput(row.start_at),
    end_at: toDubaiInput(row.end_at),
    status: row.status,
    scope: row.scope,
    branch_ids: row.branchIds,
    display_priority: row.display_priority,
    product_ids: row.productIds,
  };
}
