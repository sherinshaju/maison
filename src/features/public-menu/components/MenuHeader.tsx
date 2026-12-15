'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { Monogram } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { menuPath } from '@/i18n/config';
import { useMenu } from './MenuProvider';
import { SearchIconButton } from './SearchEntry';

/** The hero places this marker where the full lockup ends; once it scrolls away the bar condenses. */
export const HERO_MARK_ID = 'menu-hero-mark';

function useCondensed() {
  const [condensed, setCondensed] = useState(false);
  useEffect(() => {
    const mark = document.getElementById(HERO_MARK_ID);
    if (!mark) return;
    const io = new IntersectionObserver(([e]) => setCondensed(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(mark);
    return () => io.disconnect();
  }, []);
  return condensed;
}

/**
 * One slim bar, always reachable: branch pill (info, never a switcher: spec §18.4), language switch.
 * Over the hero it is transparent; after the hero's lockup scrolls away it gains the green glass
 * and the monogram. Only opacity and transform change, never height.
 */
export function MenuHeader() {
  const { data, t, open, track } = useMenu();
  const { branch, locale } = data;
  const other = locale === 'ar' ? 'en' : 'ar';
  const condensed = useCondensed();
  const fade = 'transition-[opacity,transform] duration-[var(--dur-base)] ease-[var(--ease-out)]';

  return (
    <header className="on-dark fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] text-brand-contrast">
      <div
        aria-hidden
        className={cn(
          'glass-brand absolute inset-0 border-b border-gold/30 bg-brand/90 backdrop-blur-[16px] backdrop-saturate-[140%]',
          'transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)]',
          condensed ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div className="relative mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 justify-start">
          <button
            type="button"
            onClick={() => open('branch', branch.id)}
            aria-label={`${branch.name}. ${t.menu.branchInfo}`}
            className={cn(
              'press inline-flex h-11 min-w-0 max-w-full items-center gap-1.5 rounded-full border border-gold/60 bg-brand-deep/30 px-3.5',
              'text-[14px] font-medium transition-colors duration-[var(--dur-fast)] [@media(hover:hover)]:hover:bg-brand-deep/60',
            )}
          >
            <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
            <span className="truncate">{branch.name}</span>
            <ChevronDown className="size-4 shrink-0 text-gold" aria-hidden />
          </button>
        </div>
        <div aria-hidden className={cn('flex items-center gap-2.5', fade, condensed ? 'opacity-100' : 'translate-y-1.5 opacity-0')}>
          <Monogram className="h-7 w-6" />
          <span className="display hidden text-[18px] leading-none sm:block">{t.brand.name}</span>
        </div>
        <div className="flex items-center justify-end gap-0.5">
          <SearchIconButton />
          <a
            href={menuPath(branch.slug, other)}
            onClick={() => track({ event_type: 'language_switch' })}
            hrefLang={other}
            lang={other}
            aria-label={t.menu.languageLabel}
            className={cn(
              'press inline-flex h-11 items-center rounded-full px-3.5 text-[14px] font-medium text-brand-contrast',
              'transition-colors duration-[var(--dur-fast)] [@media(hover:hover)]:hover:bg-brand-deep/60',
            )}
          >
            {t.menu.language}
          </a>
        </div>
      </div>
    </header>
  );
}
