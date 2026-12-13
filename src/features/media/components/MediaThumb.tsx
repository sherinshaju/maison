import Image from 'next/image';
import { Film } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { mediaUrl } from '@/lib/media';

type Thumb = { storage_path: string | null; source_url: string | null; media_type: 'image' | 'video'; alt_en: string | null };

/** Square preview for media lists and pickers. */
export function MediaThumb({ media, className, sizes = '160px' }: { media: Thumb; className?: string; sizes?: string }) {
  const src = mediaUrl(media);
  return (
    <div className={cn('relative overflow-hidden rounded-[var(--radius-control)] bg-surface-muted', className)}>
      {media.media_type === 'video' ? (
        <div className="absolute inset-0 grid place-items-center text-muted">
          {src ? <video src={src} muted playsInline preload="metadata" className="absolute inset-0 size-full object-cover" /> : null}
          <span className="relative grid size-9 place-items-center rounded-full bg-brand-deep/70 text-white"><Film className="size-4" aria-hidden /></span>
        </div>
      ) : src ? (
        <Image src={src} alt={media.alt_en ?? ''} fill sizes={sizes} className="object-cover" unoptimized={!media.storage_path} />
      ) : null}
    </div>
  );
}
