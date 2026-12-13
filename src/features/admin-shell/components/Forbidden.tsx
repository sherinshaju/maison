import Link from 'next/link';
import { Lock } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';

/** Shown when a page's permission check fails (the server refuses the data too). */
export function Forbidden({ what }: { what: string }) {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div className="max-w-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-muted text-muted"><Lock className="size-6" aria-hidden /></span>
        <h1 className="mt-3 text-[26px]">You can’t open {what}</h1>
        <p className="mt-1 text-muted">Your role doesn’t include this. Ask a Super Admin if you need it.</p>
        <Link href="/admin" className={buttonClass('secondary', 'md', 'mt-5')}>Back to dashboard</Link>
      </div>
    </div>
  );
}
