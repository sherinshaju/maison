'use client';

import * as RadixSwitch from '@radix-ui/react-switch';
import { cn } from '@/components/ui/cn';

type Props = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: 'md' | 'lg';
  tone?: 'brand' | 'success';
};

/** Accessible toggle; large size is the one-handed sold-out switch (maison-ui-design Step 5). */
export function Switch({ checked, onCheckedChange, label, disabled, size = 'md', tone = 'brand' }: Props) {
  const lg = size === 'lg';
  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors duration-[var(--dur-fast)]',
        'disabled:cursor-not-allowed disabled:opacity-50 data-[state=unchecked]:bg-line',
        tone === 'success' ? 'data-[state=checked]:bg-success' : 'data-[state=checked]:bg-brand',
        lg ? 'h-8 w-14' : 'h-6 w-11',
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'block rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)]',
          lg ? 'size-7 data-[state=checked]:translate-x-[calc(24px*var(--dir))]' : 'size-5 data-[state=checked]:translate-x-[calc(20px*var(--dir))]',
          'translate-x-[calc(1px*var(--dir))]',
        )}
      />
    </RadixSwitch.Root>
  );
}
