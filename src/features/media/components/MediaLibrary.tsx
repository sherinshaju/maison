'use client';

import { useMemo, useRef, useState } from 'react';
import { Images, Search, Trash2, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { ConfirmDialog, Dialog } from '@/components/admin/Dialog';
import { EmptyState } from '@/components/admin/Display';
import { Field, Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { formatDate } from '@/lib/format/date';
import { mediaUrl } from '@/lib/media';
import { deleteMedia, updateMediaMeta } from '../actions';
import { useUpload } from '../hooks/useUpload';
import type { MediaItem } from '../types';
import { MediaThumb } from './MediaThumb';

type Filter = 'all' | 'image' | 'video' | 'unused';

export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, uploading } = useUpload();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) =>
      (filter === 'all' || (filter === 'unused' ? m.usage === 0 : m.media_type === filter)) &&
      (!q || [m.alt_en, m.alt_ar, m.storage_path, ...m.tags].some((v) => v?.toLowerCase().includes(q))));
  }, [items, filter, query]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter media">
          {(['all', 'image', 'video', 'unused'] as Filter[]).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
              className={cn('press h-9 rounded-full border px-3.5 text-[13px] font-medium',
                filter === f ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface hover:border-gold/60')}>
              {{ all: 'All', image: 'Images', video: 'Videos', unused: 'Not used' }[f]}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="relative flex-1 lg:w-72">
            <span className="sr-only">Search media</span>
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input type="search" placeholder="Search description or tag" value={query} onChange={(e) => setQuery(e.target.value)} className="ps-10" />
          </label>
          <input ref={fileRef} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,video/mp4"
            onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ''; }} />
          <Button onClick={() => fileRef.current?.click()} loading={uploading} icon={<Upload className="size-4" aria-hidden />}>Upload</Button>
        </div>
      </div>
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {shown.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => setEditing(m)} className="press group block w-full text-start">
                <MediaThumb media={m} className="aspect-square" sizes="220px" />
                <p className="mt-1.5 truncate text-[13px] font-medium group-hover:text-brand">{m.alt_en || 'No description'}</p>
                <p className="text-[12px] text-muted">{m.usage ? `Used in ${m.usage} place${m.usage > 1 ? 's' : ''}` : 'Not used'}</p>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={Images} title={items.length ? 'Nothing matches' : 'No media yet'}
          body={items.length ? 'Try another filter or search.' : 'Upload product photos, banner artwork and videos to reuse them across branches.'} />
      )}
      {editing ? <MediaDetail key={editing.id} item={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function MediaDetail({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const { register, handleSubmit } = useForm({ defaultValues: { alt_en: item.alt_en ?? '', alt_ar: item.alt_ar ?? '', tags: item.tags.join(', ') } });
  const save = useAction(updateMediaMeta, { onSuccess: onClose });
  const remove = useAction(deleteMedia, { onSuccess: onClose });
  const url = mediaUrl(item);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Media details" size="lg"
      footer={(
        <>
          <Button variant="ghost" className="me-auto text-danger" onClick={() => setConfirm(true)} disabled={item.usage > 0}
            icon={<Trash2 className="size-4" aria-hidden />} title={item.usage ? 'Used on the menu — replace it there first' : undefined}>Delete</Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={save.pending} onClick={handleSubmit((v) => save.run({
            id: item.id, alt_en: v.alt_en, alt_ar: v.alt_ar, tags: v.tags.split(',').map((t) => t.trim()).filter(Boolean),
          }))}>Save</Button>
        </>
      )}>
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
        <div>
          <MediaThumb media={item} className="aspect-square w-full" sizes="400px" />
          <dl className="mt-3 grid grid-cols-2 gap-y-1 text-[13px]">
            <dt className="text-muted">Type</dt><dd>{item.mime_type}</dd>
            {item.width ? <><dt className="text-muted">Size</dt><dd>{item.width} × {item.height}</dd></> : null}
            {item.file_size ? <><dt className="text-muted">File</dt><dd>{Math.round(item.file_size / 1024)} KB</dd></> : null}
            <dt className="text-muted">Added</dt><dd>{formatDate(item.created_at)}</dd>
            <dt className="text-muted">Used</dt><dd>{item.usage ? `${item.usage} place${item.usage > 1 ? 's' : ''}` : 'Not used'}</dd>
          </dl>
          {url ? <a href={url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[13px] text-brand underline underline-offset-4">Open original</a> : null}
        </div>
        <div className="space-y-4">
          <Field label="Description (English)" hint="Describe what’s in the picture. Screen readers read this to guests.">
            {(id, d) => <Input id={id} aria-describedby={d} {...register('alt_en')} />}
          </Field>
          <Field label="Description (Arabic)" dir="rtl">
            {(id, d) => <Input id={id} aria-describedby={d} dir="rtl" lang="ar" {...register('alt_ar')} />}
          </Field>
          <Field label="Tags" hint="Comma separated, e.g. coffee, festive">
            {(id, d) => <Input id={id} aria-describedby={d} {...register('tags')} />}
          </Field>
        </div>
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Delete this file?" confirmLabel="Delete file" loading={remove.pending}
        body="The file is removed from the library for good. It isn’t used anywhere on the menu." onConfirm={() => remove.run(item.id)} />
    </Dialog>
  );
}
