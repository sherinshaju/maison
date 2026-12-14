'use client';

import { useLayoutEffect, type RefObject } from 'react';

const KINDS = ['image', 'title'] as const;

/** Reads a CSS time token in milliseconds (the build may serialise 420ms as .42s). */
function tokenMs(value: string, fallback: number): number {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return /ms\s*$/.test(value) ? n : n * 1000;
}

/**
 * Shared-element entrance: the tapped row's photo and title travel into the sheet.
 * A fixed "ghost" flies from the row to where the sheet's element will rest, while the
 * real elements stay hidden; both land together because the ghost uses the sheet's own
 * duration and curve (--dur-sheet, --ease-drawer). Transform only; skipped under reduced
 * motion. Elements are matched by `data-shared="image" | "title"` on both sides.
 */
export function useSharedEntrance(rootRef: RefObject<HTMLElement | null>, origin: HTMLElement | null | undefined) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const drawer = root?.closest<HTMLElement>('[data-vaul-drawer]');
    if (!root || !drawer || !origin?.isConnected) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // The sheet has only just started to rise: this is how far it still has to travel.
    const box = drawer.getBoundingClientRect();
    const rise = box.top - (window.innerHeight - box.height);
    const tokens = getComputedStyle(document.documentElement);
    const duration = tokenMs(tokens.getPropertyValue('--dur-sheet'), 420);
    const easing = tokens.getPropertyValue('--ease-drawer').trim() || 'ease-out';
    const rtl = getComputedStyle(root).direction === 'rtl';
    const undo: Array<() => void> = [];

    for (const kind of KINDS) {
      const from = origin.querySelector<HTMLElement>(`[data-shared="${kind}"]`);
      const to = root.querySelector<HTMLElement>(`[data-shared="${kind}"]`);
      if (!from || !to) continue;
      const a = from.getBoundingClientRect();
      const raw = to.getBoundingClientRect();
      const b = { left: raw.left, right: raw.right, top: raw.top - rise, width: raw.width, height: raw.height };
      if (!a.width || !b.width) continue;

      // Photo: the row's (already loaded) image stretched to the final frame. Title: the final text, scaled down.
      const ghost = (kind === 'image' ? from : to).cloneNode(true) as HTMLElement;
      const target = getComputedStyle(to);
      Object.assign(ghost.style, {
        position: 'fixed', left: `${b.left}px`, top: `${b.top}px`, right: 'auto', bottom: 'auto',
        width: `${b.width}px`, height: `${b.height}px`, margin: '0', zIndex: '60', pointerEvents: 'none',
        borderRadius: target.borderRadius, overflow: 'hidden', transition: 'none',
        transformOrigin: rtl && kind === 'title' ? '100% 0' : '0 0',
      });
      ghost.removeAttribute('data-shared');
      ghost.setAttribute('aria-hidden', 'true');

      let start: string;
      if (kind === 'image') {
        start = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
      } else {
        const scale = parseFloat(getComputedStyle(from).fontSize) / parseFloat(target.fontSize) || 1;
        const dx = rtl ? a.right - b.right : a.left - b.left;
        start = `translate(${dx}px, ${a.top - b.top}px) scale(${scale})`;
      }

      document.body.appendChild(ghost);
      from.style.visibility = 'hidden';
      to.style.visibility = 'hidden';
      const animation = ghost.animate([{ transform: start }, { transform: 'none' }], { duration, easing, fill: 'both' });
      // Restores synchronously, so an interrupted flight (sheet closed, effect re-run) never
      // un-hides elements that a newer flight has just hidden.
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        ghost.remove();
        from.style.visibility = '';
        to.style.visibility = '';
      };
      animation.finished.then(done, () => undefined);
      undo.push(() => {
        done();
        animation.cancel();
      });
    }
    return () => undo.forEach((fn) => fn());
  }, [rootRef, origin]);
}
