import { ImageOff } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { MediaThumb } from '@/features/media/components/MediaThumb';
import type { BannerMedia } from '../types';

type Props = { media: BannerMedia | null; headline?: string | null; subline?: string | null; className?: string; sizes?: string };

/** 16:9 preview with the headline over a soft gradient, like the public menu carousel. */
export function BannerPreview({ media, headline, subline, className, sizes = '(min-width: 768px) 320px, 100vw' }: Props) {
  return (
    <div className={cn('relative aspect-video w-full overflow-hidden rounded-[var(--radius-tile)] bg-surface-muted', className)}>
      {media ? (
        <div className="absolute inset-0"><MediaThumb media={media} className="size-full" sizes={sizes} /></div>
      ) : (
        <div className="absolute inset-0 grid place-items-center text-muted"><ImageOff className="size-6" aria-hidden /></div>
      )}
      {headline ? (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-deep/85 via-brand-deep/35 to-transparent p-3 pt-10">
          <p className="font-display text-[18px] font-semibold leading-tight text-brand-contrast">{headline}</p>
          {subline ? <p className="mt-0.5 line-clamp-1 text-[12px] text-brand-contrast/85">{subline}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
