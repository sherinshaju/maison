'use server';

import * as yup from 'yup';
import sharp from 'sharp';
import { AppError } from '@/lib/errors';
import { requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin, revalidateMenus } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';
import { listMedia } from './api/listMedia';
import { UPLOAD_LIMITS, type MediaItem } from './types';

const UPLOADERS = ['media.manage', 'banners.manage_branch', 'offers.manage_branch'];

/** Checks the real file type from its first bytes (never trust the browser's MIME type). */
function sniff(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | 'video/mp4' | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp') return 'video/mp4';
  return null;
}

const finalizeSchema = yup.object({
  path: yup.string().matches(/^(library|branches\/[0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpe?g|png|webp|mp4)$/i).required(),
  alt_en: yup.string().trim().max(200).default(''),
});

/** Called after the browser uploaded to Storage: validates, re-encodes images, records the media row. */
export async function finalizeUpload(input: { path: string; alt_en?: string }) {
  return runAction<MediaItem>(async () => {
    await requirePermission(UPLOADERS);
    const data = await validate(finalizeSchema, input);
    const supabase = await createClient();
    const bucket = supabase.storage.from('media');
    const remove = () => bucket.remove([data.path]);

    const { data: blob, error } = await bucket.download(data.path);
    if (error || !blob) throw new AppError('UPLOAD_INVALID', 'The upload didn’t finish. Try again.');
    const buf = Buffer.from(await blob.arrayBuffer());
    const kind = sniff(buf.subarray(0, 16));
    if (!kind) { await remove(); throw new AppError('UPLOAD_INVALID'); }

    let row: Record<string, unknown>;
    if (kind === 'video/mp4') {
      if (buf.length > UPLOAD_LIMITS.video.maxBytes) { await remove(); throw new AppError('UPLOAD_INVALID'); }
      row = { storage_path: data.path, media_type: 'video', mime_type: kind, file_size: buf.length };
    } else {
      if (buf.length > UPLOAD_LIMITS.image.maxBytes) { await remove(); throw new AppError('UPLOAD_INVALID'); }
      // Re-encode: strips EXIF/GPS and anything hidden, caps size, WebP for fast mobile loading.
      const { data: out, info } = await sharp(buf).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      const webpPath = data.path.replace(/\.[a-z0-9]+$/i, '.opt.webp');
      const up = await bucket.upload(webpPath, out, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' });
      if (up.error) { await remove(); throw up.error; }
      await remove();
      row = { storage_path: webpPath, media_type: 'image', mime_type: 'image/webp', file_size: out.length, width: info.width, height: info.height };
    }
    const inserted = check(await supabase.from('media').insert({ ...row, alt_en: data.alt_en || null }).select().single());
    refreshAdmin();
    return { ...(inserted as MediaItem), tags: (inserted as MediaItem).tags ?? [], usage: 0 };
  }, 'Uploaded.');
}

const metaSchema = yup.object({
  id: yup.string().uuid().required(),
  alt_en: yup.string().trim().max(200).default(''),
  alt_ar: yup.string().trim().max(200).default(''),
  tags: yup.array(yup.string().trim().lowercase().max(30).required()).max(12).default([]),
});

export async function updateMediaMeta(input: yup.InferType<typeof metaSchema>) {
  return runAction(async () => {
    await requirePermission('media.manage');
    const data = await validate(metaSchema, input);
    const supabase = await createClient();
    check(await supabase.from('media').update({ alt_en: data.alt_en || null, alt_ar: data.alt_ar || null, tags: data.tags }).eq('id', data.id));
    revalidateMenus({ all: true });
    return null;
  }, 'Saved.');
}

/** Deletes unused media only (spec §13). FK restrict in the DB blocks deletes of media in use too. */
export async function deleteMedia(id: string) {
  return runAction(async () => {
    await requirePermission('media.manage');
    await validate(yup.object({ id: yup.string().uuid().required() }), { id });
    const supabase = await createClient();
    const [item] = (await listMedia({ limit: 500 })).filter((m) => m.id === id);
    if (!item) throw new AppError('NOT_FOUND');
    if (item.usage > 0) throw new AppError('MEDIA_IN_USE');
    check(await supabase.from('media').delete().eq('id', id));
    if (item.storage_path) await supabase.storage.from('media').remove([item.storage_path]);
    refreshAdmin();
    return null;
  }, 'Deleted.');
}

/** For the MediaPicker dialog: only roles whose forms have a picker (products, categories, offers, banners). */
export async function searchMedia(input: { type?: 'image' | 'video'; query?: string }) {
  return runAction(async () => {
    await requirePermission([...UPLOADERS, 'products.manage', 'categories.manage', 'offers.manage_global', 'banners.manage_global']);
    return listMedia({ type: input.type, query: input.query?.slice(0, 60), limit: 60 });
  });
}
