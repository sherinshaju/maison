'use client';

import { cn } from '@/components/ui/cn';
import { scrollToCategory, sectionId, useCategorySpy } from '../hooks/useCategorySpy';
import { useMenu } from './MenuProvider';

const ITEM = 44; // px: one rail row (touch-target height), also the marker's travel step

/** Wide screens: a sticky category list beside the menu; a gold marker slides to the section being read. */
export function CategoryRail() {
  const { data, t } = useMenu();
  const [active, setActive] = useCategorySpy(data.categories);
  const index = Math.max(0, data.categories.findIndex((c) => c.id === active));

  return (
    <nav aria-label={t.menu.allItems} className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto lg:block">
      <p className="display text-[22px] leading-none">{t.menu.categories}</p>
      <ul className="relative mt-5 border-s border-line">
        <li aria-hidden className="pointer-events-none absolute -start-px top-0 h-11 w-0.5 bg-gold transition-transform duration-[var(--dur-base)] ease-[var(--ease-in-out)] motion-reduce:transition-none"
          style={{ transform: `translateY(${index * ITEM}px)` }} />
        {data.categories.map((c) => {
          const on = c.id === active;
          return (
            <li key={c.id}>
              <a
                href={`#${sectionId(c.id)}`}
                aria-current={on ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setActive(c.id);
                  scrollToCategory(c.id);
                }}
                className={cn(
                  'flex h-11 items-center ps-5 text-[15px] transition-colors duration-[var(--dur-fast)]',
                  on ? 'font-medium text-brand' : 'text-muted hover:text-ink',
                )}
              >
                {c.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
