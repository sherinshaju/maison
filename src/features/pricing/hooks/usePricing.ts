'use client';

import { startTransition, useOptimistic } from 'react';
import { toast } from 'sonner';
import { setAssignment, setAvailability, setBranchPrice } from '@/features/branch-menu/actions';
import type { BranchProductRow } from '@/features/branch-menu/api/getBranchProducts';
import type { ActionResult } from '@/lib/errors';
import { applyChange, type PricingChange } from '../utils';

/**
 * Optimistic branch-menu edits (like AvailabilityBoard): the row changes at once, the server
 * action runs, and the page re-renders with the saved data (or rolls back on failure).
 */
export function usePricing(branchId: string, rows: BranchProductRow[]) {
  const [optimistic, apply] = useOptimistic(rows, applyChange);

  function run(change: PricingChange, call: () => Promise<ActionResult<unknown>>, success?: string) {
    return new Promise<boolean>((resolve) => {
      startTransition(async () => {
        apply(change);
        let res: ActionResult<unknown>;
        try {
          res = await call();
        } catch {
          res = { ok: false, code: 'UNEXPECTED', message: 'Couldn’t reach the server. Check your connection and try again.', referenceId: '' };
        }
        if (res.ok) toast.success(success ?? res.message ?? 'Saved.');
        else toast.error(res.message, { description: res.referenceId ? `Reference ${res.referenceId}` : undefined });
        resolve(res.ok);
      });
    });
  }

  return {
    rows: optimistic,
    setPrice: (productIds: string[], price: string | null, success?: string) =>
      run({ kind: 'price', productIds, price }, () => setBranchPrice({ branchId, productIds, price }), success),
    setAssigned: (productIds: string[], assigned: boolean, success?: string) =>
      run({ kind: 'assign', productIds, assigned }, () => setAssignment({ branchIds: [branchId], productIds, assigned }), success),
    setAvailable: (productId: string, available: boolean, success?: string) =>
      run({ kind: 'available', productIds: [productId], available }, () => setAvailability({ branchId, productId, available }), success),
  };
}

export type PricingApi = ReturnType<typeof usePricing>;
