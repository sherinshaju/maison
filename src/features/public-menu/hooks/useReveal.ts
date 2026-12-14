'use client';

import { useEffect } from 'react';

/**
 * Gentle, once-only scroll reveal for elements marked `data-reveal`.
 * Anything already on screen at mount is left alone, so first paint is never hidden.
 * Neighbours that enter together are staggered by `--stagger` (motion.css).
 */
export function useReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fold = window.innerHeight * 0.95;
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal=""]'))
      .filter((el) => el.getBoundingClientRect().top > fold);
    if (!targets.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        entering.forEach((e, i) => {
          const el = e.target as HTMLElement;
          el.style.transitionDelay = `calc(var(--stagger) * ${Math.min(i, 5)})`;
          el.dataset.reveal = 'in';
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );
    targets.forEach((el) => {
      el.dataset.reveal = 'pending';
      io.observe(el);
    });
    return () => {
      io.disconnect();
      // Anything still waiting becomes visible again (also keeps React StrictMode's re-run working).
      targets.forEach((el) => { if (el.dataset.reveal === 'pending') el.dataset.reveal = ''; });
    };
  }, []);
}
