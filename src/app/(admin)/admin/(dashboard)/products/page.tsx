import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus } from 'lucide-react';
import { PageHeader, Skeleton } from '@/components/admin/Display';
import { buttonClass } from '@/components/ui/Button';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { getProductOptions, listProducts } from '@/features/products/api/listProducts';
import { ProductList } from '@/features/products/components/ProductList';
import type { ProductFilters } from '@/features/products/utils';

export const metadata = { title: 'Products' };

type Search = { q?: string; category?: string; status?: string; archived?: string };
type Props = { searchParams: Promise<Search> };

function toFilters(s: Search): ProductFilters {
  const status = s.status === 'draft' || s.status === 'active' || s.status === 'archived' ? s.status : '';
  return { query: (s.q ?? '').slice(0, 80), category: s.category ?? '', status, showArchived: s.archived === '1' };
}

async function Content({ searchParams }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('products.manage')) return <Forbidden what="products" />;
  const [products, options, search] = await Promise.all([listProducts(), getProductOptions(), searchParams]);
  return <ProductList products={products} categories={options.categories} initial={toFilters(search)} />;
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-[1fr_220px_180px]"><Skeleton className="h-11" /><Skeleton className="h-11" /><Skeleton className="h-11" /></div>
      {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[72px]" />)}
    </div>
  );
}

export default function ProductsPage(props: Props) {
  return (
    <>
      <PageHeader title="Products" description="The central catalogue. Changes to names, photos and descriptions show at every branch that carries the product."
        actions={<Link href="/admin/products/new" className={buttonClass('primary')}><Plus className="size-4" aria-hidden />Add product</Link>} />
      <Suspense fallback={<ListSkeleton />}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
