'use client';

import { iconKeys } from '@/components/ui/icons';
import { cn } from '@/components/ui/cn';
import { CategoryIcon } from './CategoryIcon';

const label = (key: string) => key.replace(/-/g, ' ');

/** Grid of icon buttons for a category (keys stored in categories.icon). */
export function IconPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">Icon</legend>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
        {['', ...iconKeys].map((key) => {
          const on = value === key;
          return (
            <button key={key || 'none'} type="button" aria-pressed={on} aria-label={key ? label(key) : 'Default icon'} title={key ? label(key) : 'Default icon'}
              onClick={() => onChange(key)}
              className={cn('press grid aspect-square min-h-11 place-items-center rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)]',
                on ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface text-brand hover:border-gold/60')}>
              <CategoryIcon icon={key || null} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
