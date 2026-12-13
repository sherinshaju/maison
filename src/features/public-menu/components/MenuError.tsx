'use client';

import { useEffect } from 'react';
import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getDictionary } from '@/i18n/dictionaries';
import type { Locale } from '@/i18n/config';

/** Error boundary content for a branch menu: plain message + retry, no technical detail. */
export function MenuError({ locale, reset, error }: { locale: Locale; reset: () => void; error: Error & { digest?: string } }) {
  const t = getDictionary(locale);
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <h1 className="text-[28px]">{t.menu.errorTitle}</h1>
        <p className="mt-2 text-muted">{t.menu.errorBody}</p>
        <Button className="mt-6" onClick={reset} icon={<RotateCw className="size-4" aria-hidden />}>{t.menu.retry}</Button>
        {error.digest ? <p className="mt-4 text-[12px] text-muted">Ref: {error.digest}</p> : null}
      </div>
    </main>
  );
}
