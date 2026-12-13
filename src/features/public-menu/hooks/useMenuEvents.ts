'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { Locale } from '@/i18n/config';

export type MenuEvent = {
  event_type: 'menu_open' | 'category_view' | 'product_view' | 'offer_view' | 'banner_view' | 'banner_click'
    | 'review_click' | 'language_switch';
  product_id?: string;
  category_id?: string;
  offer_id?: string;
  banner_id?: string;
};

export type MenuEvents = { track: (event: MenuEvent) => void };

/**
 * First-party, cookie-less analytics (analytics-tracking skill). Events are batched and
 * sent with sendBeacon; failures are dropped silently and never block the guest.
 */
export function useMenuEvents(branchId: string, locale: Locale): MenuEvents {
  const queue = useRef<Record<string, unknown>[]>([]);
  const seen = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const events = queue.current.splice(0, 50);
    if (!events.length) return;
    const body = JSON.stringify({ events });
    try {
      const sent = navigator.sendBeacon?.('/api/events', new Blob([body], { type: 'application/json' }));
      if (!sent) void fetch('/api/events', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } });
    } catch {
      /* analytics must never break the menu */
    }
  }, []);

  const track = useCallback(
    (event: MenuEvent) => {
      // Views count once per page load; clicks always count.
      const once = !event.event_type.endsWith('click') && event.event_type !== 'language_switch';
      const key = `${event.event_type}:${event.product_id ?? event.category_id ?? event.offer_id ?? event.banner_id ?? ''}`;
      if (once && seen.current.has(key)) return;
      seen.current.add(key);
      queue.current.push({ ...event, branch_id: branchId, locale });
      if (queue.current.length >= 20) flush();
      else if (!timer.current) timer.current = setTimeout(flush, 4000);
    },
    [branchId, locale, flush],
  );

  useEffect(() => {
    const source = new URLSearchParams(window.location.search).get('src') === 'qr' ? 'qr' : 'link';
    queue.current.push({ event_type: 'menu_open', branch_id: branchId, locale, source });
    flush();
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, [branchId, locale, flush]);

  return { track };
}
