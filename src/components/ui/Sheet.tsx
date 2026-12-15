'use client';

import type { ReactNode, RefObject } from 'react';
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
  /** Focused when the sheet opens instead of the close button (e.g. a search field). */
  initialFocus?: RefObject<HTMLElement | null>;
};

/**
 * Bottom sheet with 1:1 drag, velocity hand-off and swipe-to-dismiss (Vaul, maison-motion §4).
 * On wide screens it stays a bottom sheet but is centred and capped in width.
 * `hideTitle` keeps the title for screen readers when the content draws its own heading.
 */
export function Sheet({ open, onOpenChange, title, description, hideTitle, closeLabel, children, className, dir, initialFocus }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-overlay fixed inset-0 z-40 bg-brand-deep/55" />
        <Drawer.Content
          dir={dir}
          onOpenAutoFocus={initialFocus ? (e) => {
            e.preventDefault();
            initialFocus.current?.focus({ preventScroll: true });
          } : undefined}
          className={cn(
            'sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col',
            'rounded-t-[24px] bg-surface shadow-[var(--shadow-raised)] outline-none',
            className,
          )}
        >
          <div className="mx-auto mb-2 mt-2.5 h-1 w-9 shrink-0 rounded-full bg-line" aria-hidden />
          <div className={cn('flex items-start justify-between gap-3 px-5 pb-1 pe-16 pt-2', hideTitle && 'sr-only')}>
            <div className="min-w-0">
              <Drawer.Title className="display text-[24px] leading-tight">{title}</Drawer.Title>
              {description ? <Drawer.Description className="mt-0.5 text-muted">{description}</Drawer.Description> : null}
            </div>
          </div>
          <Drawer.Close
            className="press absolute end-4 top-5 z-10 grid size-11 place-items-center rounded-full bg-surface text-ink shadow-[0_1px_2px_rgb(8_42_31/0.12)] ring-1 ring-line"
            aria-label={closeLabel}
          >
            <X className="size-[18px]" aria-hidden />
          </Drawer.Close>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(env(safe-area-inset-bottom),1.25rem)]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export const SheetClose = Drawer.Close;
