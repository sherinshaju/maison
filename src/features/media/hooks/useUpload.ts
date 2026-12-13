'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/browser';
import { finalizeUpload } from '../actions';
import { UPLOAD_LIMITS, type MediaItem } from '../types';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' };

/**
 * Uploads files straight to Supabase Storage (bucket policies apply), then asks the server to
 * verify and optimise them. `folder` is 'library' or `branches/<branchId>` for branch managers.
 */
export function useUpload(folder = 'library') {
  const [uploading, setUploading] = useState(0);

  async function upload(files: FileList | File[]): Promise<MediaItem[]> {
    const list = Array.from(files);
    const done: MediaItem[] = [];
    for (const file of list) {
      const kind = file.type.startsWith('video/') ? 'video' : 'image';
      const limits = UPLOAD_LIMITS[kind];
      if (!(limits.types as readonly string[]).includes(file.type) || file.size > limits.maxBytes) {
        toast.error(`${file.name}: use a JPG, PNG or WebP image up to 8 MB, or an MP4 video up to 30 MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const path = `${folder}/${crypto.randomUUID()}.${EXT[file.type]}`;
        const { error } = await createClient().storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 200);
        const res = await finalizeUpload({ path, alt_en: alt });
        if (res.ok) done.push(res.data);
        else toast.error(`${file.name}: ${res.message}`);
      } catch {
        toast.error(`${file.name} didn’t upload. Check your connection and try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (done.length) toast.success(done.length === 1 ? 'Uploaded.' : `${done.length} files uploaded.`);
    return done;
  }

  return { upload, uploading: uploading > 0 };
}
