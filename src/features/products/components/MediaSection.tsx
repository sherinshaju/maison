'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Star, X } from 'lucide-react';
import { Panel } from '@/components/admin/Display';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { MediaPickerDialog } from '@/features/media/components/MediaPicker';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import type { MediaItem } from '@/features/media/types';
import { moveItem, normaliseMedia } from '../utils';
import type { ProductMediaEntry } from '../types';

type Props = { entries: ProductMediaEntry[]; onChange: (entries: ProductMediaEntry[]) => void; error?: string };

const MAX = 12;

/** Main photo + gallery + optional video, all reused from the media library (spec §4.2). */
export function MediaSection({ entries, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const set = (list: ProductMediaEntry[]) => onChange(normaliseMedia(list));

  function add(items: MediaItem[]) {
    const known = new Set(entries.map((e) => e.id));
    const added = items.filter((m) => !known.has(m.id)).map((m) => ({
      id: m.id, storage_path: m.storage_path, source_url: m.source_url, media_type: m.media_type, alt_en: m.alt_en, is_primary: false,
    }));
    set([...entries, ...added].slice(0, MAX));
  }

  return (
    <Panel title="Photos and video"
      actions={<Button variant="secondary" size="sm" onClick={() => setOpen(true)} disabled={entries.length >= MAX} icon={<ImagePlus className="size-4" aria-hidden />}>Add</Button>}>
      {entries.length ? (
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((m, i) => (
            <li key={m.id} className={cn('flex gap-3 rounded-[var(--radius-tile)] border p-2.5', m.is_primary ? 'border-gold bg-gold-soft/30' : 'border-line')}>
              <MediaThumb media={m} className="size-20 shrink-0" sizes="80px" />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{m.alt_en || (m.media_type === 'video' ? 'Video' : 'Photo')}</p>
                  <p className="text-[12px] text-muted">{m.is_primary ? 'Main photo' : m.media_type === 'video' ? 'Video' : `Gallery photo ${i + 1}`}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {!m.is_primary && m.media_type === 'image' ? (
                    <Button variant="ghost" size="sm" onClick={() => set(entries.map((e) => ({ ...e, is_primary: e.id === m.id })))}
                      icon={<Star className="size-3.5" aria-hidden />}>Make main</Button>
                  ) : null}
                  <Button variant="ghost" size="icon" onClick={() => set(moveItem(entries, i, -1))} disabled={i === 0} aria-label="Move earlier">
                    <ArrowUp className="size-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => set(moveItem(entries, i, 1))} disabled={i === entries.length - 1} aria-label="Move later">
                    <ArrowDown className="size-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-danger" onClick={() => set(entries.filter((e) => e.id !== m.id))} aria-label="Remove from product">
                    <X className="size-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <button type="button" onClick={() => setOpen(true)}
          className="press flex w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-tile)] border border-dashed border-line px-6 py-10 text-muted hover:border-gold/60">
          <ImagePlus className="size-6" aria-hidden />
          <span className="text-[14px] font-medium text-ink">Add photos or a video</span>
          <span className="text-[12px]">The first photo is the main one guests see. Removing a photo here keeps it in the media library.</span>
        </button>
      )}
      {error ? <p className="mt-2 text-[12px] font-medium text-danger" role="alert">{error}</p> : null}
      <MediaPickerDialog open={open} onOpenChange={setOpen} onSelect={add} multiple title="Add photos or video" />
    </Panel>
  );
}
