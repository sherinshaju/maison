'use client';

import { ConfirmDialog } from '@/components/admin/Dialog';
import { useAction } from '@/components/admin/useAction';
import { deleteCategory, setCategoryStatus } from '../actions';
import type { CategoryItem } from '../types';

/**
 * Empty categories can be deleted. Categories with products can't (the database refuses),
 * so we offer to hide them instead — products and prices stay untouched.
 */
export function DeleteCategoryDialog({ category, onClose }: { category: CategoryItem; onClose: () => void }) {
  const remove = useAction(deleteCategory, { onSuccess: onClose });
  const hide = useAction(setCategoryStatus, { onSuccess: onClose });
  const onOpenChange = (open: boolean) => { if (!open) onClose(); };

  if (category.productCount > 0) {
    const n = category.productCount;
    return (
      <ConfirmDialog open onOpenChange={onOpenChange} tone="primary" title={`${category.name} can’t be deleted`}
        confirmLabel={category.status === 'active' ? 'Hide category' : 'Close'} loading={hide.pending}
        body={category.status === 'active'
          ? `It still has ${n} product${n === 1 ? '' : 's'}. Move them to another category first, or hide the category: it disappears from every branch menu, and its products and prices are kept.`
          : `It still has ${n} product${n === 1 ? '' : 's'}. It’s already hidden from every branch menu. Move its products to another category first if you want to delete it.`}
        onConfirm={() => (category.status === 'active' ? hide.run({ id: category.id, status: 'archived' }) : onClose())} />
    );
  }

  return (
    <ConfirmDialog open onOpenChange={onOpenChange} title={`Delete ${category.name}?`} confirmLabel="Delete category" loading={remove.pending}
      body="It has no products. The category and its names are removed for good, and any sub-categories become main categories."
      onConfirm={() => remove.run(category.id)} />
  );
}
