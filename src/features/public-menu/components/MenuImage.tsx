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
};

/** Product/banner photo with a branded placeholder when there's no image yet. */
export function MenuImage({ media, locale, sizes, className, priority, fallbackAlt = '', dimmed }: Props) {
  const src = media?.type === 'video' ? mediaUrl(media.poster) : mediaUrl(media);
  return (
    <div className={cn(!className?.includes('absolute') && 'relative', 'overflow-hidden bg-surface-muted', className)}>
      {src ? (
        <Image
          src={src}
          alt={mediaAlt(media, locale) || fallbackAlt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={!media?.path && !media?.poster?.path}
          className={cn(
            'object-cover transition-[filter,opacity] duration-[var(--dur-fast)] ease-[var(--ease-out)]',
            dimmed && 'opacity-60 grayscale',
          )}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center" aria-hidden>
          <Monogram className="h-1/3 max-h-12 w-auto opacity-40" />
        </div>
      )}
    </div>
  );
}
