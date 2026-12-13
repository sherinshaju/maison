import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { listMedia } from '@/features/media/api/listMedia';
import { MediaLibrary } from '@/features/media/components/MediaLibrary';

export const metadata = { title: 'Media library' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('media.manage')) return <Forbidden what="the media library" />;
  const items = await listMedia({ limit: 500 });
  return <MediaLibrary items={items} />;
}

export default function MediaPage() {
  return (
    <>
      <PageHeader title="Media library" description="Photos and videos used across all branch menus. Upload once, reuse everywhere." />
      <Suspense fallback={<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>}>
        <Content />
      </Suspense>
    </>
  );
}
