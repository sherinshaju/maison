'use client';

import { useId, useMemo, useState } from 'react';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Layers, Plus, Search } from 'lucide-react';
import { EmptyState } from '@/components/admin/Display';
import { Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { reorderCategories, setCategoryStatus } from '../actions';
import { filterCategories, reorderIds } from '../utils';
import type { CategoryItem } from '../types';
import { CategoryDialog } from './CategoryDialog';
import { CategoryRow } from './CategoryRow';
import { DeleteCategoryDialog } from './DeleteCategoryDialog';

/** Ordered category list with drag (mouse, touch or keyboard) reorder (S2.2). */
export function CategoryManager({ categories }: { categories: CategoryItem[] }) {
  const dndId = useId(); // stable ids for dnd-kit (avoids hydration mismatch)
  const [query, setQuery] = useState('');
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);
  const [editing, setEditing] = useState<CategoryItem | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CategoryItem | null>(null);
  const reorder = useAction(reorderCategories);
  const status = useAction(setCategoryStatus);

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const ordered = useMemo(() => (pendingOrder ? pendingOrder.map((id) => byId.get(id)).filter((c): c is CategoryItem => Boolean(c)) : categories),
    [pendingOrder, byId, categories]);
  const shown = filterCategories(ordered, query);
  const searching = query.trim().length > 0;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const next = reorderIds(ordered.map((c) => c.id), String(active.id), String(over.id));
    setPendingOrder(next);
    await reorder.run({ ids: next });
    setPendingOrder(null);
  }

  const nameOf = (id: unknown) => byId.get(String(id))?.name ?? 'Category';
  const positionOf = (id: unknown) => ordered.findIndex((c) => c.id === String(id)) + 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search categories</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search categories" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>Add category</Button>
      </div>
      {categories.length ? (
        <p className="text-[13px] text-muted" aria-live="polite">
          {searching ? 'Clear the search to change the order.' : 'Drag the handle, or focus it and use the arrow keys, to change the order guests see.'}
          {reorder.pending ? ' Saving order…' : ''}
        </p>
      ) : null}
      {shown.length ? (
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => void onDragEnd(e)}
          accessibility={{
            screenReaderInstructions: { draggable: 'To move a category, press space or enter, use the up and down arrow keys, then press space or enter again to drop it. Press escape to cancel.' },
            announcements: {
              onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
              onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} is over position ${positionOf(over.id)}.` : undefined),
              onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} dropped at position ${positionOf(over.id)}.` : `${nameOf(active.id)} dropped.`),
              onDragCancel: ({ active }) => `Moving ${nameOf(active.id)} cancelled.`,
            },
          }}>
          <SortableContext items={shown.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">
              {shown.map((c) => (
                <CategoryRow key={c.id} category={c} position={positionOf(c.id)} parentName={c.parentId ? byId.get(c.parentId)?.name ?? null : null}
                  dragDisabled={searching || reorder.pending} busy={status.pending}
                  onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)}
                  onToggleHidden={() => void status.run({ id: c.id, status: c.status === 'active' ? 'archived' : 'active' })} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <EmptyState icon={categories.length ? Search : Layers} title={categories.length ? 'Nothing matches' : 'No categories yet'}
          body={categories.length ? 'Try another search.' : 'Add categories like Breakfast, Hot coffee or Desserts, then add products to them.'}
          action={categories.length ? undefined : <Button onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>Add category</Button>} />
      )}
      {editing ? (
        <CategoryDialog key={editing === 'new' ? 'new' : editing.id} category={editing === 'new' ? null : editing} categories={categories}
          onClose={() => setEditing(null)} />
      ) : null}
      {deleting ? <DeleteCategoryDialog key={deleting.id} category={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
