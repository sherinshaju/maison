import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth/session';
import { canViewQr } from '@/features/admin-shell/access';
import { createClient } from '@/lib/supabase/server';
import { qrPdf, qrPng, qrSvg } from '@/features/qr/render';
import { QR_CONTENT_TYPES, menuBaseUrl, parseQrFormat, qrFileName, qrTargetUrl, shortMenuUrl } from '@/features/qr/utils';

// QR downloads (S5.1). Reads cookies, so it always runs at request time (Cache Components).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ branchId: string }> }) {
  const user = await getAdminUser();
  if (!user) return error(401, 'UNAUTHENTICATED', 'Your session ended. Sign in again.');
  if (!canViewQr(user.permissions)) return error(403, 'FORBIDDEN', 'Your role doesn’t allow this.');

  const { branchId } = await params;
  const format = parseQrFormat(request.nextUrl.searchParams.get('format'));
  if (!UUID.test(branchId)) return error(404, 'NOT_FOUND', 'That branch doesn’t exist.');
  if (!format) return error(400, 'VALIDATION', 'Choose png, svg or pdf.');

  // RLS decides access: branch users only get their own branches back.
  const supabase = await createClient();
  const { data: branch, error: dbError } = await supabase
    .from('branches')
    .select('slug, branch_translations(locale, name)')
    .eq('id', branchId)
    .maybeSingle();
  if (dbError) return error(500, 'UNEXPECTED', 'Something went wrong on our side.');
  if (!branch) return error(404, 'NOT_FOUND', 'That branch doesn’t exist or isn’t one of yours.');

  const slug = branch.slug as string;
  const name = ((branch.branch_translations ?? []) as { locale: string; name: string }[]).find((t) => t.locale === 'en')?.name ?? slug;
  const base = menuBaseUrl(process.env.NEXT_PUBLIC_MENU_BASE_URL, request.nextUrl.origin);
  const target = qrTargetUrl(base, slug);

  let body: BodyInit;
  if (format === 'svg') body = await qrSvg(target);
  else if (format === 'png') body = new Uint8Array(await qrPng(target, 1200));
  else body = new Uint8Array(await qrPdf({ url: target, branchName: name, shortUrl: shortMenuUrl(base, slug) }));

  return new Response(body, {
    headers: {
      'Content-Type': QR_CONTENT_TYPES[format],
      'Content-Disposition': `attachment; filename="${qrFileName(slug, format)}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
