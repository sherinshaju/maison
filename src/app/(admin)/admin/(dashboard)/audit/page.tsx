import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle, ClipboardList } from 'lucide-react';
import { EmptyState, PageHeader, Skeleton } from '@/components/admin/Display';
import { buttonClass } from '@/components/ui/Button';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { dubaiDay } from '@/features/analytics';
import { getAuditActors, getAuditLog, type AuditEntry } from '@/features/audit/api/getAuditLog';
import { AuditFiltersBar } from '@/features/audit/components/AuditFiltersBar';
import { AuditList } from '@/features/audit/components/AuditList';
import { AuditPagination } from '@/features/audit/components/AuditPagination';
import { parseAuditFilters, type AuditSearchParams } from '@/features/audit/filters';
import { getAdminUser } from '@/lib/auth/session';
import { toAppError } from '@/lib/errors';

export const metadata = { title: 'Audit log' };

type Props = { searchParams: Promise<AuditSearchParams> };

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('audit.view')) return <Forbidden what="the audit log" />;
  const filters = parseAuditFilters(await searchParams, user.branches.map((b) => b.id));
  const filtered = Boolean(filters.entity || filters.branch || filters.actor || filters.from || filters.to);

  const [log, actors] = await Promise.all([
    getAuditLog(user, filters).then(
      (ok) => ({ ok, error: null }),
      (err: unknown) => ({ ok: null, error: toAppError(err).userMessage }),
    ),
    user.permissions.has('users.manage') ? getAuditActors() : Promise.resolve([]),
  ]);
  const result: { entries: AuditEntry[]; total: number } | null = log.ok;
  const error = log.error;

  return (
    <div className="space-y-4">
      <AuditFiltersBar filters={filters} branches={user.branches} actors={actors} today={dubaiDay()} />
      {!result ? (
        <EmptyState icon={AlertTriangle} title="Couldn’t load the audit log" body={`${error ?? ''} Refresh the page to try again.`} />
      ) : result.entries.length ? (
        <>
          <AuditList entries={result.entries} />
          <AuditPagination filters={filters} total={result.total} shown={result.entries.length} />
        </>
      ) : filters.page > 1 && result.total > 0 ? (
        <EmptyState icon={ClipboardList} title="This page is empty" body="There are fewer changes than that."
          action={<Link href="/admin/audit" className={buttonClass('secondary')}>Back to the newest changes</Link>} />
      ) : (
        <EmptyState icon={ClipboardList} title={filtered ? 'No changes match these filters' : 'No changes recorded yet'}
          body={filtered ? 'Try another branch, type or date range.' : 'Every change to products, prices, availability, offers, banners, branches and users appears here.'}
          action={filtered ? <Link href="/admin/audit" className={buttonClass('secondary')}>Clear filters</Link> : undefined} />
      )}
    </div>
  );
}

function AuditSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[92px]" />
      {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-16" />)}
    </div>
  );
}

export default function AuditPage(props: Props) {
  return (
    <>
      <PageHeader title="Audit log" description="Who changed what, and when. Times are UAE time." />
      <Suspense fallback={<AuditSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
