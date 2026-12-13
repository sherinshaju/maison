import type { BranchRecord } from '@/features/branches/types';

/** How many review / Maps links are missing across the branches. */
export function missingLinkCount(branches: Pick<BranchRecord, 'googleReviewUrl' | 'googleMapsUrl'>[]): number {
  return branches.reduce((n, b) => n + (b.googleReviewUrl ? 0 : 1) + (b.googleMapsUrl ? 0 : 1), 0);
}
