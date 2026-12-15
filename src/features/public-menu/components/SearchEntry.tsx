'use client';

import { Search } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { useMenu } from './MenuProvider';

/** Round search button for the header: always one tap away while browsing. */
export function SearchIconButton() {
  const { t, open } = useMenu();
  return (
    <button
      type="button"
      onClick={() => open('search', '')}
      aria-label={t.menu.searchOpen}
      className={cn(
        'press grid size-11 place-items-center rounded-full text-brand-contrast',
        'transition-colors duration-[var(--dur-fast)] [@media(hover:hover)]:hover:bg-brand-deep/60',
      )}
    >
      <Search className="size-5" aria-hidden />
    </button>
  );
}

/** Field-shaped button at the top of the menu, so guests see search exists before they scroll. */
export function SearchField() {
  const { t, open } = useMenu();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:pt-10">
      <button
        type="button"
        onClick={() => open('search', '')}
        className={cn(
          'press flex h-12 w-full items-center gap-3 rounded-[12px] border border-line bg-surface px-4 text-start text-[15px] text-muted lg:mx-auto lg:max-w-xl',
          'transition-colors duration-[var(--dur-fast)] [@media(hover:hover)]:hover:border-gold',
        )}
      >
        <Search className="size-[18px] shrink-0 text-brand" aria-hidden />
        <span className="truncate">{t.menu.searchPlaceholder}</span>
      </button>
    </div>
  );
}
