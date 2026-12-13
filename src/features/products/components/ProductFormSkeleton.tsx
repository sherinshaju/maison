import { Skeleton } from '@/components/admin/Display';

/** Same shape as the product form while it loads. */
export function ProductFormSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton className="h-[520px] rounded-[var(--radius-card)]" />
      <Skeleton className="h-48 rounded-[var(--radius-card)]" />
      <Skeleton className="h-56 rounded-[var(--radius-card)]" />
    </div>
  );
}
