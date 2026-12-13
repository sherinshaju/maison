import Link from 'next/link';
import { ImageOff, Star } from 'lucide-react';
import { StatusChip, Table } from '@/components/admin/Display';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import { formatAED } from '@/lib/format/money';
import type { ProductListItem } from '../types';

function Thumb({ product, className }: { product: ProductListItem; className: string }) {
  return product.image ? (
    <MediaThumb media={product.image} className={className} sizes="64px" />
  ) : (
    <div className={`grid place-items-center rounded-[var(--radius-control)] bg-surface-muted text-muted ${className}`}>
      <ImageOff className="size-4" aria-hidden />
    </div>
  );
}

function Names({ product }: { product: ProductListItem }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 font-medium">
        <span className="truncate">{product.name}</span>
        {product.isFeatured ? <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-label="Featured" /> : null}
      </p>
      {product.nameAr ? <p className="truncate text-[13px] text-muted" dir="rtl" lang="ar">{product.nameAr}</p> : null}
    </div>
  );
}

const branchText = (n: number) => (n ? `${n} branch${n > 1 ? 'es' : ''}` : 'No branches');

/** Phone layout: one tappable card per product. */
export function ProductCards({ products }: { products: ProductListItem[] }) {
  return (
    <ul className="space-y-2">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/products/${p.id}`}
            className="press flex min-h-[72px] items-center gap-3 rounded-[var(--radius-tile)] border border-line bg-surface p-3 hover:border-gold/60">
            <Thumb product={p} className="size-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <Names product={p} />
              <p className="mt-0.5 truncate text-[12px] text-muted">{p.categoryName} · {branchText(p.branchCount)}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="tabular text-[14px] font-medium">{formatAED(p.basePrice)}</span>
              <StatusChip status={p.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tablet and desktop layout. */
export function ProductTable({ products }: { products: ProductListItem[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <th scope="col"><span className="sr-only">Photo</span></th>
          <th scope="col">Product</th>
          <th scope="col">Category</th>
          <th scope="col">Default price</th>
          <th scope="col">Status</th>
          <th scope="col">Branches</th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => (
          <tr key={p.id}>
            <td className="w-16"><Thumb product={p} className="size-11" /></td>
            <td className="max-w-[320px]">
              <Link href={`/admin/products/${p.id}`} className="block rounded-[var(--radius-control)] hover:text-brand focus-visible:outline-2 focus-visible:outline-gold">
                <Names product={p} />
              </Link>
            </td>
            <td className="text-muted">{p.categoryName}</td>
            <td className="tabular">{formatAED(p.basePrice)}</td>
            <td><StatusChip status={p.status} /></td>
            <td className="text-muted">{branchText(p.branchCount)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
