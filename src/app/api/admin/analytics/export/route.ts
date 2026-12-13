import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth/session';
import { toAppError } from '@/lib/errors';
import { getAnalytics, pickAnalyticsBranch } from '@/features/analytics/api/getAnalytics';
import { fileSafe, toCsv } from '@/features/analytics/csv';
import { resolveRange } from '@/features/analytics/range';
import { REPORTS, reportTable, type ReportKind } from '@/features/analytics/report';

// CSV export of one analytics report (spec §14.2). Request-time only (reads the session cookie),
// so nothing is cached; the RPC re-checks the permission and branch scope in the database.
function problem(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: NextRequest) {
  const user = await getAdminUser();
  if (!user) return problem(401, 'UNAUTHENTICATED', 'Your session ended. Sign in again.');
  if (!user.role) return problem(403, 'FORBIDDEN', 'Your role doesn’t allow this.');
  if (!user.permissions.has('analytics.view_all') && !user.permissions.has('analytics.view_branch')) {
    return problem(403, 'FORBIDDEN', 'Your role doesn’t include analytics.');
  }

  const params = request.nextUrl.searchParams;
  const report = params.get('report') as ReportKind | null;
  if (!report || !REPORTS.includes(report)) return problem(400, 'VALIDATION', 'Choose a report: by_day, by_branch or top_products.');
  const from = params.get('from');
  const to = params.get('to');
  const range = resolveRange({ range: params.get('range') ?? (from && to ? 'custom' : null), from, to });
  const requestedBranch = params.get('branch');
  const branchId = pickAnalyticsBranch(user, requestedBranch);
  if (requestedBranch && !branchId) return problem(403, 'FORBIDDEN', 'You can’t export analytics for that branch.');

  try {
    const data = await getAnalytics(user, range, branchId);
    const { headers, rows } = reportTable(data, report);
    const branchName = branchId ? user.branches.find((b) => b.id === branchId)?.name ?? 'branch' : 'all-branches';
    const filename = `msm-${report.replace('_', '-')}-${fileSafe(branchName)}-${range.from}-to-${range.to}.csv`;
    return new NextResponse(toCsv(headers, rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    const e = toAppError(err);
    return problem(e.code === 'FORBIDDEN' ? 403 : 500, e.code, e.userMessage);
  }
}
