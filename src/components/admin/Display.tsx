import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/components/ui/cn';

export type Status = 'draft' | 'active' | 'archived' | 'inactive' | 'scheduled' | 'expired' | 'sold_out' | 'custom' | 'default';

const statusStyles: Record<Status, [string, string]> = {
  active: ['Active', 'bg-success-bg text-success'],
  draft: ['Draft', 'bg-surface-muted text-muted'],
  archived: ['Archived', 'bg-danger-bg text-danger'],
  inactive: ['Inactive', 'bg-surface-muted text-muted'],
  scheduled: ['Scheduled', 'bg-warning-bg text-warning'],
  expired: ['Expired', 'bg-surface-muted text-muted'],
  sold_out: ['Sold out', 'bg-danger-bg text-danger'],
  custom: ['Custom price', 'bg-warning-bg text-warning'],
  default: ['Default price', 'bg-surface-muted text-muted'],
};

export function StatusChip({ status, label }: { status: Status; label?: string }) {
  const [text, cls] = statusStyles[status];
  return <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium', cls)}>{label ?? text}</span>;
}

/** Live state of something scheduled (offers, banners). */
export function scheduleStatus(status: string, startAt: string, endAt: string | null): Status {
  if (status !== 'active') return status === 'draft' ? 'draft' : 'inactive';
  const now = Date.now();
  if (new Date(startAt).getTime() > now) return 'scheduled';
  if (endAt && new Date(endAt).getTime() <= now) return 'expired';
  return 'active';
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[32px] leading-tight sm:text-[36px]">{title}</h1>
        {description ? <p className="mt-1 max-w-[70ch] text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({ title, actions, children, className, padded = true }: {
  title?: string; actions?: ReactNode; children: ReactNode; className?: string; padded?: boolean;
}) {
  return (
    <section className={cn('rounded-[var(--radius-card)] border border-line bg-surface', className)}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-[20px]">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className={padded ? 'p-5' : undefined}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-line px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-gold-soft text-brand"><Icon className="size-6" aria-hidden /></span>
      <h3 className="mt-3 text-[20px]">{title}</h3>
      {body ? <p className="mt-1 max-w-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, emphasis }: { icon: LucideIcon; label: string; value: ReactNode; hint?: ReactNode; emphasis?: boolean }) {
  return (
    <div className={cn('flex items-center gap-4 rounded-[var(--radius-card)] border p-4',
      emphasis ? 'border-transparent bg-brand text-brand-contrast' : 'border-line bg-surface')}>
      <span className={cn('grid size-12 shrink-0 place-items-center rounded-full', emphasis ? 'bg-white/10 text-gold' : 'bg-gold-soft/70 text-brand')}>
        <Icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn('text-[13px]', emphasis ? 'text-brand-contrast/80' : 'text-muted')}>{label}</p>
        <p className="tabular font-display text-[30px] font-semibold leading-none">{value}</p>
        {hint ? <p className={cn('mt-1 text-[12px]', emphasis ? 'text-brand-contrast/75' : 'text-muted')}>{hint}</p> : null}
      </div>
    </div>
  );
}

/** Table shell with consistent styling; columns are plain <th>/<td>. */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface', className)}>
      <table className="w-full min-w-[640px] border-collapse text-start text-[14px] [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_th]:bg-surface-muted/60 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-muted [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_tr:hover]:bg-bg/60">
        {children}
      </table>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-[var(--radius-control)] bg-surface-muted motion-reduce:animate-none', className)} aria-hidden />;
}
