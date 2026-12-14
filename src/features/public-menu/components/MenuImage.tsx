'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Monogram } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { mediaAlt, mediaUrl } from '@/lib/media';
import type { Locale } from '@/i18n/config';
import type { MenuMedia } from '../types';

type Props = {
  media: MenuMedia | null | undefined;
  locale: Locale;
  sizes: string;
  className?: string;
  priority?: boolean;
  fallbackAlt?: string;
  dimmed?: boolean;
  /** `contain` shows the whole photo on a transparent box (photo viewer). */
  fit?: 'cover' | 'contain';
};

/**
 * Product/banner photo. Fades and settles in once loaded (priority images are visible at
 * first paint so LCP never waits); a branded placeholder stands in when there's no image.
 */
export function MenuImage({ media, locale, sizes, className, priority, fallbackAlt = '', dimmed, fit = 'cover' }: Props) {
  const [loaded, setLoaded] = useState(Boolean(priority));
  const src = media?.type === 'video' ? mediaUrl(media.poster) : mediaUrl(media);
  return (
    <div className={cn(!className?.includes('absolute') && 'relative', 'overflow-hidden', fit === 'cover' && 'bg-surface-muted', className)}>
      {src ? (
        <Image
          src={src}
          alt={mediaAlt(media, locale) || fallbackAlt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={!media?.path && !media?.poster?.path}
          data-loaded={loaded}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          draggable={false}
          className={cn('settle', fit === 'cover' ? 'object-cover' : 'object-contain', dimmed && 'opacity-60 grayscale')}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center" aria-hidden>
          <Monogram className="h-1/3 max-h-12 w-auto opacity-40" />
        </div>
      )}
    </div>
  );
}
