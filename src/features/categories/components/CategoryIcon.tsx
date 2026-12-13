import { createElement } from 'react';
import { iconFor } from '@/components/ui/icons';

/** Renders the Lucide icon stored on a category (falls back to a plate icon). */
export function CategoryIcon({ icon, className = 'size-5' }: { icon: string | null | undefined; className?: string }) {
  return createElement(iconFor(icon), { className, 'aria-hidden': true });
}
