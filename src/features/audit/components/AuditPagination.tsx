import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { auditQuery, PAGE_SIZE, type AuditFilters } from '../filters';

const nf = new Intl.NumberFormat('en-GB');

export function AuditPagination({ filters, total, shown }: { filters: AuditFilters; total: number; shown: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = (filters.page - 1) * PAGE_SIZE + 1;
  const prev = filters.page > 1 ? `/admin/audit${auditQuery(filters, { page: filters.page - 1 })}` : null;
  const next = filters.page < pages ? `/admin/audit${auditQuery(filters, { page: filters.page + 1 })}` : null;
  return (
    <nav aria-label="Audit log pages" className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-[13px] text-muted">
        Showing {nf.format(first)}–{nf.format(first + shown - 1)} of {nf.format(total)} changes · page {filters.page} of {pages}
      </p>
      <div className="flex gap-2">
        {prev ? (
          <Link href={prev} className={buttonClass('secondary')} rel="prev"><ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />Newer</Link>
        ) : <span className={buttonClass('secondary', 'md', 'pointer-events-none opacity-50')} aria-disabled><ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />Newer</span>}
        {next ? (
          <Link href={next} className={buttonClass('secondary')} rel="next">Older<ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></Link>
        ) : <span className={buttonClass('secondary', 'md', 'pointer-events-none opacity-50')} aria-disabled>Older<ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></span>}
      </div>
    </nav>
  );
}
