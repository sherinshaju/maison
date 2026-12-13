import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { EmptyState, PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { toAppError } from '@/lib/errors';
import { getAnalytics, pickAnalyticsBranch } from '@/features/analytics/api/getAnalytics';
import { AnalyticsFilters } from '@/features/analytics/components/AnalyticsFilters';
import { AnalyticsView } from '@/features/analytics/components/AnalyticsView';
import { dubaiDay, resolveRange } from '@/features/analytics/range';
import type { AnalyticsReport } from '@/features/analytics/report';

export const metadata = { title: 'Analytics' };

type Props = { searchParams: Promise<{ range?: string; from?: string; to?: string; branch?: string }> };

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('analytics.view_all') && !user.permissions.has('analytics.view_branch')) return <Forbidden what="Analytics" />;
  const params = await searchParams;
  const range = resolveRange(params);
  const branchId = pickAnalyticsBranch(user, params.branch);
  const branchName = branchId ? user.branches.find((b) => b.id === branchId)?.name ?? 'This branch' : user.branches.length > 1 ? 'All branches' : user.branches[0]?.name ?? 'All branches';

  let report: AnalyticsReport | null = null;
  let error: string | null = null;
  try {
    report = await getAnalytics(user, range, branchId);
  } catch (err) {
    error = toAppError(err).userMessage;
  }

  return (
    <div className="space-y-5">
      <AnalyticsFilters key={`${range.preset}-${range.from}-${range.to}`} range={range} today={dubaiDay()} branchId={branchId} branches={user.branches} />
      {report ? (
        <AnalyticsView report={report} range={range} branchId={branchId} branchName={branchName} />
      ) : (
        <EmptyState icon={AlertTriangle} title="Couldn’t load analytics" body={`${error ?? ''} Refresh the page to try again.`} />
      )}
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-11 w-32 rounded-full" />)}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[92px]" />)}</div>
      <Skeleton className="h-80" />
      <div className="grid gap-5 lg:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div>
    </div>
  );
}

export default function AnalyticsPage(props: Props) {
  return (
    <>
      <PageHeader title="Analytics" description="How guests use the menus: scans, visits, popular items and promotions. No personal data is collected." />
      <Suspense fallback={<AnalyticsSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
