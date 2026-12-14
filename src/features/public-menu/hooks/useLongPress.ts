'use client';

import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

const HOLD_MS = 450;   // long enough not to fire on a tap or at the start of a scroll
const SLOP_PX = 10;    // finger drift allowed before the hold is treated as a scroll

/**
 * Press-and-hold on an element (touch, pen or mouse). The click that follows a completed hold
 * is swallowed, so a hold never also triggers the parent's tap action.
 * Spread the returned handlers on the element.
 */
export function useLongPress(onHold: () => void, enabled = true) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  }, []);
  useEffect(() => clear, [clear]);

  if (!enabled) return {};
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        fired.current = true;
        clear();
        onHold();
      }, HOLD_MS);
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current;
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP_PX) clear();
    },
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    // Android fires contextmenu on a long press; the hold replaces the browser's image menu.
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClickCapture: (e: MouseEvent) => {
      if (!fired.current) return;
      fired.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
