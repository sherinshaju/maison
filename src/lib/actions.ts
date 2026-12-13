import 'server-only';
import type { AnySchema, InferType } from 'yup';
import { ValidationError } from 'yup';
import { unstable_rethrow } from 'next/navigation';
import { AppError, fail, type ActionResult } from '@/lib/errors';

/** Validates input with the same yup schema the form uses; maps errors to field messages. */
export async function validate<S extends AnySchema>(schema: S, input: unknown): Promise<InferType<S>> {
  try {
    return (await schema.validate(input, { abortEarly: false, stripUnknown: true })) as InferType<S>;
  } catch (err) {
    if (err instanceof ValidationError) {
      const fieldErrors: Record<string, string> = {};
      for (const e of err.inner.length ? err.inner : [err]) if (e.path && !fieldErrors[e.path]) fieldErrors[e.path] = e.message;
      throw new AppError('VALIDATION', 'Some details need fixing.', { fieldErrors });
    }
    throw err;
  }
}

/** Wraps an action body: returns { ok, data } or a safe { ok: false, message } — never throws to the client. */
export async function runAction<T>(body: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    const data = await body();
    return { ok: true, data, message };
  } catch (err) {
    unstable_rethrow(err); // redirect()/notFound() must propagate
    return fail(err);
  }
}

/** Throws an AppError for a Supabase error result. */
export function check<T>(result: { data: T; error: { code?: string; message?: string } | null }): T {
  if (result.error) throw result.error;
  return result.data;
}
