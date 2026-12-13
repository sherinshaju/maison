// AppError: every failure the user can see (maison-code-standards rule 9).
export type ErrorCode =
  | 'VALIDATION' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'RATE_LIMITED'
  | 'MEDIA_IN_USE' | 'UPLOAD_INVALID' | 'UNAUTHENTICATED' | 'UNEXPECTED';

const defaultMessages: Record<ErrorCode, string> = {
  VALIDATION: 'Some details need fixing.',
  FORBIDDEN: 'Your role doesn’t allow this. Ask a Super Admin if you need access.',
  NOT_FOUND: 'That item no longer exists. Refresh the page.',
  CONFLICT: 'That already exists. Use a different name or slug.',
  RATE_LIMITED: 'Too many attempts. Wait a minute and try again.',
  MEDIA_IN_USE: 'This file is used on the menu. Replace it there first.',
  UPLOAD_INVALID: 'Use a JPG, PNG or WebP image (max 8 MB) or an MP4 video (max 30 MB).',
  UNAUTHENTICATED: 'Your session ended. Sign in again.',
  UNEXPECTED: 'Something went wrong on our side.',
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly userMessage: string;
  readonly referenceId: string;
  readonly retryable: boolean;
  readonly fieldErrors?: Record<string, string>;

  constructor(code: ErrorCode, userMessage?: string, opts: { cause?: unknown; fieldErrors?: Record<string, string> } = {}) {
    super(userMessage ?? defaultMessages[code], { cause: opts.cause });
    this.code = code;
    this.userMessage = userMessage ?? defaultMessages[code];
    this.referenceId = `MSM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    this.retryable = code === 'UNEXPECTED' || code === 'RATE_LIMITED';
    this.fieldErrors = opts.fieldErrors;
  }
}

type PgLikeError = { code?: string; message?: string; details?: string };

/** Maps Supabase / Postgres / unknown errors to an AppError. Never leaks raw messages. */
export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const e = (err ?? {}) as PgLikeError;
  switch (e.code) {
    case '42501': {
      // Our triggers raise readable permission messages; keep those, hide anything else.
      const msg = e.message && /^You do not have permission|^Only contact details/.test(e.message) ? e.message : undefined;
      return new AppError('FORBIDDEN', msg, { cause: err });
    }
    case 'PGRST301':
    case 'PGRST303': return new AppError('UNAUTHENTICATED', undefined, { cause: err });
    case '23505': return new AppError('CONFLICT', undefined, { cause: err });
    case '23503': return new AppError('MEDIA_IN_USE', 'This item is still used elsewhere, so it can’t be removed.', { cause: err });
    case '23514':
    case '22P02': return new AppError('VALIDATION', undefined, { cause: err });
    case 'PGRST116': return new AppError('NOT_FOUND', undefined, { cause: err });
    default: break;
  }
  if (process.env.NODE_ENV !== 'production') console.error('[toAppError]', err);
  return new AppError('UNEXPECTED', undefined, { cause: err });
}

/** Shape returned by every server action. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; code: ErrorCode; message: string; referenceId: string; fieldErrors?: Record<string, string> };

export function fail(err: unknown): Extract<ActionResult, { ok: false }> {
  const e = toAppError(err);
  return { ok: false, code: e.code, message: e.userMessage, referenceId: e.referenceId, fieldErrors: e.fieldErrors };
}
