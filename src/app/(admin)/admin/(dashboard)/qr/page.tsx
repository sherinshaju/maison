import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { listBranches } from '@/features/branches/api/listBranches';
import { getMenuBase } from '@/features/qr/api/getMenuBase';
import { QrBoard } from '@/features/qr/components/QrBoard';
import { qrSvg } from '@/features/qr/render';
import type { QrItem } from '@/features/qr/types';
import { publicMenuUrl, qrTargetUrl } from '@/features/qr/utils';
import { getAdminUser } from '@/lib/auth/session';
import { canViewQr } from '@/features/admin-shell/access';

export const metadata = { title: 'QR codes' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!canViewQr(user.permissions)) return <Forbidden what="QR codes" />;
  const [branches, base] = await Promise.all([listBranches(), getMenuBase()]);
  const items: QrItem[] = await Promise.all(branches.map(async (b) => {
    const target = qrTargetUrl(base, b.slug);
    return {
      id: b.id, slug: b.slug, name: b.nameEn, status: b.status, target, url: publicMenuUrl(base, b.slug),
      svg: await qrSvg(target), version: b.qrVersion, generatedAt: b.qrGeneratedAt,
    };
  }));
  return <QrBoard items={items} canRegenerate={user.permissions.has('qr.manage')} />;
}

export default function QrPage() {
  return (
    <>
      <PageHeader title="QR codes" description="Each branch has one permanent QR code. It keeps working when the menu, prices or design change." />
      <Suspense fallback={<div className="grid gap-3 xl:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-80" />)}</div>}>
        <Content />
      </Suspense>
    </>
  );
}
