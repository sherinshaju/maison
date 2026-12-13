'use client';

import { useCallback, useState, useTransition } from 'react';
import { toast } from 'sonner';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ActionResult } from '@/lib/errors';

type Options<T, F extends FieldValues> = {
  success?: string | ((data: T) => string);
  setError?: UseFormSetError<F>;
  onSuccess?: (data: T) => void;
};

/**
 * Runs a server action, shows a toast for the outcome, maps field errors back onto the form,
 * and never clears the user's input on failure (maison-code-standards rules 8–9).
 */
export function useAction<A extends unknown[], T, F extends FieldValues = FieldValues>(
  action: (...args: A) => Promise<ActionResult<T>>,
  opts: Options<T, F> = {},
) {
  const [pending, startTransition] = useTransition();
  const [lastError, setLastError] = useState<string | null>(null);

  const run = useCallback(
    (...args: A) =>
      new Promise<ActionResult<T>>((resolve) => {
        startTransition(async () => {
          let result: ActionResult<T>;
          try {
            result = await action(...args);
          } catch {
            result = { ok: false, code: 'UNEXPECTED', message: 'Couldn’t reach the server. Check your connection and try again.', referenceId: '' };
          }
          if (result.ok) {
            setLastError(null);
            const msg = typeof opts.success === 'function' ? opts.success(result.data) : opts.success ?? result.message;
            if (msg) toast.success(msg);
            opts.onSuccess?.(result.data);
          } else {
            setLastError(result.message);
            if (result.fieldErrors && opts.setError) {
              for (const [field, message] of Object.entries(result.fieldErrors)) {
                opts.setError(field as Path<F>, { type: 'server', message });
              }
            }
            toast.error(result.message, { description: result.referenceId ? `Reference ${result.referenceId}` : undefined });
          }
          resolve(result);
        });
      }),
    [action, opts],
  );

  return { run, pending, lastError };
}
