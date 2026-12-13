import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { PageHeader, Skeleton, StatusChip } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getAdminUser } from '@/lib/auth/session';
import { getProduct, getProductBranchRows } from '@/features/products/api/getProduct';
import { getProductOptions } from '@/features/products/api/listProducts';
import { BranchAssignment } from '@/features/products/components/BranchAssignment';
import { BranchPricingTable } from '@/features/products/components/BranchPricingTable';
import { ProductForm } from '@/features/products/components/ProductForm';
import { ProductFormSkeleton } from '@/features/products/components/ProductFormSkeleton';

export const metadata = { title: 'Edit product' };

type Props = { params: Promise<{ id: string }> };

async function Content({ params }: Props) {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('products.manage')) return <Forbidden what="products" />;
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const [options, rows] = await Promise.all([getProductOptions(), getProductBranchRows(product.id, user.branches)]);
  const branches = user.branches.map((b) => ({ id: b.id, name: b.name, status: b.status }));
  const assignedIds = rows.filter((r) => r.isAssigned).map((r) => r.branchId);
  const can = {
    assign: user.permissions.has('products.manage'),
    price: user.permissions.has('pricing.edit_branch'),
    availability: user.permissions.has('availability.edit'),
  };
  return (
    <>
      <PageHeader title={product.en.name} description="Shared details show at every branch that carries this product. Branch prices and availability stay as they are when you save."
        actions={<StatusChip status={product.status} />} />
      <div className="space-y-5">
        <ProductForm key={product.id} product={product} options={options} branches={branches}
          canEditDefaultPrice={user.permissions.has('pricing.edit_default')} />
        <BranchAssignment key={assignedIds.join(',')} productId={product.id} branches={branches} assignedIds={assignedIds} />
        <BranchPricingTable productId={product.id} productName={product.en.name} basePrice={product.basePrice} rows={rows} can={can} />
      </div>
    </>
  );
}

export default function EditProductPage(props: Props) {
  return (
    <Suspense fallback={<><Skeleton className="mb-6 h-12 w-72" /><ProductFormSkeleton /></>}>
      <Content {...props} />
    </Suspense>
  );
}
