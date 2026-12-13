import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { getProductOptions } from '@/features/products/api/listProducts';
import { ProductForm } from '@/features/products/components/ProductForm';
import { ProductFormSkeleton } from '@/features/products/components/ProductFormSkeleton';

export const metadata = { title: 'Add product' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('products.manage')) return <Forbidden what="products" />;
  const options = await getProductOptions();
  return (
    <ProductForm product={null} options={options} canEditDefaultPrice={user.permissions.has('pricing.edit_default')}
      branches={user.branches.map((b) => ({ id: b.id, name: b.name, status: b.status }))} />
  );
}

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Add product" description="Save as a draft until it’s ready. Drafts never appear on branch menus." />
      <Suspense fallback={<ProductFormSkeleton />}>
        <Content />
      </Suspense>
    </>
  );
}
