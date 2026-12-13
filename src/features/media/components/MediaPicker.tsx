'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Search, Upload, X } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import { Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { searchMedia } from '../actions';
import { useUpload } from '../hooks/useUpload';
import type { MediaItem } from '../types';
import { MediaThumb } from './MediaThumb';

type PickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  type?: 'image' | 'video';
  folder?: string;
  title?: string;
};

/** Choose from the media library or upload new files (spec §13: media is reused, never copied). */
export function MediaPickerDialog({ open, onOpenChange, onSelect, multiple, type, folder, title = 'Choose media' }: PickerProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, uploading } = useUpload(folder);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    const res = await searchMedia({ type, query: q });
    setLoading(false);
    if (res.ok) setItems(res.data);
  }, [type]);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => void load(query), query ? 250 : 0);
    return () => clearTimeout(id);
  }, [open, query, load]);

  function toggle(id: string) {
    setSelected((s) => (multiple ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const added = await upload(files);
    if (added.length) {
      setItems((list) => [...added, ...list]);
      setSelected((s) => (multiple ? [...s, ...added.map((a) => a.id)] : [added[0].id]));
    }
  }

  function confirm() {
    onSelect(items.filter((i) => selected.includes(i.id)));
    setSelected([]);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} size="lg"
      footer={(
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={confirm} disabled={!selected.length}>{multiple && selected.length > 1 ? `Use ${selected.length} files` : 'Use selected'}</Button>
        </>
      )}>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search media</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" placeholder="Search by description or tag" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
        </label>
        <input ref={fileRef} type="file" hidden multiple={multiple} accept={type === 'video' ? 'video/mp4' : type === 'image' ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,video/mp4'}
          onChange={(e) => { void onFiles(e.target.files); e.target.value = ''; }} />
        <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={uploading} icon={<Upload className="size-4" aria-hidden />}>Upload</Button>
      </div>
      {loading && !items.length ? (
        <p className="py-10 text-center text-muted">Loading…</p>
      ) : items.length ? (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {items.map((m) => {
            const on = selected.includes(m.id);
            return (
              <li key={m.id}>
                <button type="button" onClick={() => toggle(m.id)} aria-pressed={on} aria-label={m.alt_en || 'Media file'}
                  className={cn('press relative block w-full rounded-[var(--radius-control)] ring-offset-2 ring-offset-surface transition-shadow', on && 'ring-2 ring-brand')}>
                  <MediaThumb media={m} className="aspect-square" />
                  {on ? <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-brand text-white"><Check className="size-3.5" aria-hidden /></span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-muted">No media yet. Upload a photo to start.</p>
      )}
    </Dialog>
  );
}

type FieldProps = {
  label: string;
  value: MediaItem | null;
  onChange: (item: MediaItem | null) => void;
  type?: 'image' | 'video';
  folder?: string;
  hint?: string;
};

/** Single media field for forms: preview, choose/replace, remove. */
export function MediaField({ label, value, onChange, type, folder, hint }: FieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-medium">{label}</p>
      <div className="flex items-center gap-3">
        {value ? (
          <MediaThumb media={value} className="size-24" />
        ) : (
          <div className="grid size-24 place-items-center rounded-[var(--radius-control)] border border-dashed border-line text-muted"><ImagePlus className="size-6" aria-hidden /></div>
        )}
        <div className="flex flex-col gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{value ? 'Replace' : 'Choose'}</Button>
          {value ? <Button variant="ghost" size="sm" onClick={() => onChange(null)} icon={<X className="size-3.5" aria-hidden />}>Remove</Button> : null}
        </div>
      </div>
      {hint ? <p className="text-[12px] text-muted">{hint}</p> : null}
      <MediaPickerDialog open={open} onOpenChange={setOpen} type={type} folder={folder} onSelect={(items) => onChange(items[0] ?? null)} />
    </div>
  );
}
