'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Eye, EyeOff, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import type { CategoryItem } from '../types';
import { CategoryIcon } from './CategoryIcon';

type Props = {
  category: CategoryItem;
  parentName: string | null;
  position: number;
  dragDisabled: boolean;
  busy: boolean;
  onEdit: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
};

/** One category in the ordered list: drag handle, icon, EN + AR names, product count, status, actions. */
export function CategoryRow({ category: c, parentName, position, dragDisabled, busy, onEdit, onToggleHidden, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: c.id, disabled: dragDisabled });
  const hidden = c.status !== 'active';
  // Vertical list: keep rows on their column while dragging.
  const style = { transform: CSS.Transform.toString(transform ? { ...transform, x: 0, scaleX: 1, scaleY: 1 } : null), transition };

  return (
    <li ref={setNodeRef} style={style}
      className={cn('flex items-center gap-2 rounded-[var(--radius-tile)] border bg-surface p-2 pe-3 sm:gap-3',
        isDragging ? 'relative z-10 border-gold shadow-[var(--shadow-raised)]' : 'border-line', hidden && !isDragging && 'bg-surface-muted/50')}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={dragDisabled}
        aria-label={`Move ${c.name}, position ${position}`}
        className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-[var(--radius-control)] text-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-gold active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40">
        <GripVertical className="size-5" aria-hidden />
      </button>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-soft/70 text-brand"><CategoryIcon icon={c.icon} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{c.name}</p>
        {c.nameAr ? <p className="truncate text-[13px] text-muted" dir="rtl" lang="ar">{c.nameAr}</p> : null}
        <p className="truncate text-[12px] text-muted">
          {c.productCount} product{c.productCount === 1 ? '' : 's'}{parentName ? ` · Inside ${parentName}` : ''}
        </p>
      </div>
      <span className="hidden sm:inline-flex">
        <StatusChip status={hidden ? 'inactive' : 'active'} label={hidden ? 'Hidden' : 'Active'} />
      </span>
      <div className="flex shrink-0 items-center">
        <Button variant="ghost" size="icon" onClick={onToggleHidden} disabled={busy} aria-label={hidden ? `Show ${c.name} on menus` : `Hide ${c.name} from menus`}
          title={hidden ? 'Show on menus' : 'Hide from menus'}>
          {hidden ? <Eye className="size-[18px]" aria-hidden /> : <EyeOff className="size-[18px]" aria-hidden />}
        </Button>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${c.name}`} title="Edit">
          <Pencil className="size-[18px]" aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" className="text-danger" onClick={onDelete} aria-label={`Delete ${c.name}`} title="Delete">
          <Trash2 className="size-[18px]" aria-hidden />
        </Button>
      </div>
    </li>
  );
}
