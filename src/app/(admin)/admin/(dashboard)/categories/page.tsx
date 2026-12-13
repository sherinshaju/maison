import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { listCategories } from '@/features/categories/api/listCategories';
import { CategoryManager } from '@/features/categories/components/CategoryManager';

export const metadata = { title: 'Categories' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('categories.manage')) return <Forbidden what="categories" />;
  const categories = await listCategories();
  return <CategoryManager categories={categories} />;
}

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" description="Menu sections in the order guests see them at every branch. Empty categories stay off the menu." />
      <Suspense fallback={(
        <div className="space-y-3">
          <div className="flex justify-between gap-3"><Skeleton className="h-11 w-full max-w-sm" /><Skeleton className="h-11 w-36" /></div>
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[66px]" />)}
        </div>
      )}>
        <Content />
      </Suspense>
    </>
  );
}
