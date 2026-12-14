'use client';

import { useState } from 'react';
import { cn } from '@/components/ui/cn';
import { mediaAlt, mediaUrl } from '@/lib/media';
import type { MenuMedia } from '../types';
import { MenuImage } from './MenuImage';
import { useMenu } from './MenuProvider';

const SLIDE = 'h-full w-full shrink-0 snap-start';

/** Swipeable photos and video for the product sheet (native scroll-snap: 1:1 tracking and momentum). */
export function ProductGallery({ media, name, dimmed }: { media: MenuMedia[]; name: string; dimmed?: boolean }) {
  const { data, t } = useMenu();
  const [index, setIndex] = useState(0);
  return (
    <div>
      <div data-shared="image" className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-surface-muted">
        <div
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
          }}
        >
          {media.map((m, i) =>
            m.type === 'video' ? (
              <VideoSlide key={m.id} media={m} label={`${t.menu.playVideo}: ${name}`} />
            ) : (
              <MenuImage key={m.id} media={m} locale={data.locale} sizes="(min-width: 1024px) 440px, 94vw" priority={i === 0}
                dimmed={dimmed} className={SLIDE} fallbackAlt={name} />
            ),
          )}
        </div>
      </div>
      {media.length > 1 ? (
        <div className="mt-2.5 flex justify-center gap-1.5" aria-hidden>
          {media.map((m, i) => (
            <span key={m.id} className={cn('h-1.5 w-1.5 rounded-full bg-line transition-[transform,background-color] duration-[var(--dur-base)] ease-[var(--ease-out)]',
              i === index && 'scale-x-[2.4] bg-gold')} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function VideoSlide({ media, label }: { media: MenuMedia; label: string }) {
  const { data } = useMenu();
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(media);
  const poster = mediaUrl(media.poster) ?? undefined;
  if (failed || !src) {
    return <MenuImage media={media} locale={data.locale} sizes="(min-width: 1024px) 440px, 94vw" className={SLIDE} />;
  }
  return (
    <video
      className={cn(SLIDE, 'bg-surface-muted object-cover')}
      src={src}
      poster={poster}
      controls
      muted
      playsInline
      preload="none"
      aria-label={mediaAlt(media, data.locale) || label}
      onError={() => setFailed(true)}
    />
  );
}
