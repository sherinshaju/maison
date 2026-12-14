'use client';

import { useReveal } from '../hooks/useReveal';

/** Mounted once per menu: turns on the scroll reveal for everything marked `data-reveal`. */
export function RevealObserver() {
  useReveal();
  return null;
}
