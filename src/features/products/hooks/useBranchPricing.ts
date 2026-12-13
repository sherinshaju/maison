'use client';

import { startTransition, useOptimistic } from 'react';
import { toast } from 'sonner';
import { setAssignment, setAvailability, setBranchPrice } from '@/features/branch-menu/actions';
import type { ActionResult } from '@/lib/errors';
import type { BranchPriceRow } from '../types';

type Patch = { branchIds: string[]; patch: Partial<BranchPriceRow> };

function report(res: ActionResult<unknown>, success: string) {
  if (res.ok) toast.success(success);
  else toast.error(res.message, { description: res.referenceId ? `Reference ${res.referenceId}` : undefined });
  return res.ok;
}

/**
 * Optimistic branch overrides for one product (spec §7.3). Each change reuses the branch-menu
 * actions, which re-check permission and branch access on the server; the page re-renders
 * with fresh rows afterwards, so failed changes roll back on their own.
 */
export function useBranchPricing(productId: string, productName: string, rows: BranchPriceRow[]) {
  const [optimistic, apply] = useOptimistic(rows, (state, { branchIds, patch }: Patch) =>
    state.map((r) => (branchIds.includes(r.branchId) ? { ...r, ...patch } : r)));

  const nameOf = (id: string) => rows.find((r) => r.branchId === id)?.branchName ?? 'this branch';

  function setAssigned(branchId: string, assigned: boolean) {
    startTransition(async () => {
      apply({ branchIds: [branchId], patch: { isAssigned: assigned, hasRow: true } });
      const res = await setAssignment({ branchIds: [branchId], productIds: [productId], assigned });
      report(res, assigned ? `${productName} added to ${nameOf(branchId)}` : `${productName} removed from ${nameOf(branchId)}`);
    });
  }

  function setAvailable(branchId: string, available: boolean) {
    startTransition(async () => {
      apply({ branchIds: [branchId], patch: { isAvailable: available } });
      const res = await setAvailability({ branchId, productId, available });
      report(res, available ? `Available at ${nameOf(branchId)}` : `Sold out at ${nameOf(branchId)}`);
    });
  }

  /** price null = use the default price. Runs branch by branch (each is checked on the server). */
  function setPrice(branchIds: string[], price: string | null) {
    if (!branchIds.length) return;
    startTransition(async () => {
      apply({ branchIds, patch: { customPrice: price } });
      let done = 0;
      let lastError: ActionResult<unknown> | null = null;
      for (const branchId of branchIds) {
        const res = await setBranchPrice({ branchId, productIds: [productId], price });
        if (res.ok) done += 1;
        else lastError = res;
      }
      if (lastError) report(lastError, '');
      if (done) {
        const where = branchIds.length === 1 ? nameOf(branchIds[0]) : `${done} branch${done === 1 ? '' : 'es'}`;
        toast.success(price === null ? `${where} now use${done === 1 ? 's' : ''} the default price` : `Branch price saved for ${where}`);
      }
    });
  }

  return { rows: optimistic, setAssigned, setAvailable, setPrice };
}
