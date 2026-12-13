'use client';

import { MenuError } from '@/features/public-menu/components/MenuError';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <MenuError locale="ar" error={error} reset={reset} />;
}
