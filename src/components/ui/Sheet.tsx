'use client';

import type { ReactNode } from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { cn } from './cn';

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  hideTitle?: boolean;
  closeLabel: string;
  children: ReactNode;
  className?: string;
  dir?: 'ltr' | 'rtl';
};

/**
 * Bottom sheet with 1:1 drag, velocity hand-off and swipe-to-dismiss (Vaul, maison-motion §4).
 * On wide screens it stays a bottom sheet but is centred and capped in width.
 */
export function Sheet({ open, onOpenChange, title, description, hideTitle, closeLabel, children, className, dir }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-brand-deep/45" />
        <Drawer.Content
          dir={dir}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col',
            'rounded-t-[22px] bg-surface shadow-[var(--shadow-raised)] outline-none',
            className,
          )}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" aria-hidden />
          <div className={cn('flex items-start justify-between gap-3 px-5 pt-3', hideTitle && 'sr-only')}>
            <div className="min-w-0">
              <Drawer.Title className="font-display text-[22px] font-semibold leading-tight">{title}</Drawer.Title>
              {description ? <Drawer.Description className="mt-0.5 text-muted">{description}</Drawer.Description> : null}
            </div>
          </div>
          {hideTitle ? null : (
            <Drawer.Close
              className="press absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-surface-muted text-ink"
              aria-label={closeLabel}
            >
              <X className="size-[18px]" aria-hidden />
            </Drawer.Close>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export const SheetClose = Drawer.Close;
