---
name: maison-motion
description: MANDATORY motion system for the MSM QR digital menu (Maison) — Apple-style smooth animation, product card → detail sheet morphs, sticky category bar with sliding indicator and scroll-spy, banner carousel, bottom sheets, loading-to-content reveals, language/RTL switching, admin micro-interactions (sold-out toggles, reordering), with exact tokens, durations and reduced-motion rules. Use for every UI task together with maison-ui-design, and whenever adding transitions, animations, gestures or "make it feel smooth / like Apple".
---

# Maison motion system

Motion should feel like an Apple app: instant response, continuous movement, things arrive from where they come from, and nothing makes the guest wait. A guest scanning a QR code at a table wants the menu now, so motion supports browsing and never delays content. Motion is part of every UI task, not a later polish pass.

## Step 1 — Load the motion skills

Use the Skill tool for whichever fits the task (`maison-ui-design` already loads `apple-design` and `emil-design-eng`):

| Task | Skill |
| --- | --- |
| Route transitions, shared-element morphs, list reorder, Suspense reveals | `react-view-transitions` |
| One element's animation (curve, duration, enter/exit) | `animate` |
| Several elements moving together (menu entrance, stagger, view swap) | `choreograph` |
| Drag, swipe, bottom sheet, carousel, swipe-to-dismiss, drag-to-reorder | `gestures` (+ `apple-design` §2–6) |
| Smoothness, jank, choosing properties | `animation-performance` |
| "What should animate here?" | `find-animation-opportunities` |
| Audit existing motion / review before merge | `improve-animations` (plan) · strict review: read `.claude/skills/review-animations/SKILL.md` + `STANDARDS.md` and apply them (that skill is user-invoked only: the user can run `/review-animations`) |
| Naming an effect someone describes | `animation-vocabulary` |

Several of these open with a fixed "Initial Response" line when invoked without a question. Skip that line: you are using them for guidance.

## Step 2 — Motion tokens (never hand-type other values)

Put these in `app/styles/motion.css` and in `lib/motion.ts` for Motion/JS:

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);       /* enter, press, most UI */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);   /* things moving on screen */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);    /* sheets, drawers */

  --dur-press: 120ms;   /* button / card press */
  --dur-fast: 160ms;    /* hover, tooltip, chip select, toggle */
  --dur-base: 220ms;    /* dropdown, tab content, small popover */
  --dur-panel: 320ms;   /* dialog, drawer, admin side panel */
  --dur-sheet: 420ms;   /* bottom sheet, large morph */
}
```

```ts
// lib/motion.ts: Apple-style springs (Motion's bounce/duration ≈ Apple's damping/response)
export const spring = {
  ui:    { type: 'spring', bounce: 0,    duration: 0.35 }, // default: critically damped
  sheet: { type: 'spring', bounce: 0.12, duration: 0.45 }, // only after a flick or drag
  morph: { type: 'spring', bounce: 0,    duration: 0.5 },  // card → detail, layout changes
} as const;
```

Rules: no `ease-in` on UI, no `transition: all`, only animate `transform`, `opacity` (plus `filter`/`clip-path` sparingly), exits faster than enters, and never start from `scale(0)` (use 0.95 + opacity 0).

## Step 3 — Transitions

The public menu is essentially one page per branch; most motion is in-page state, not routes. Use React `<ViewTransition>` (bundled with the Next.js App Router) where a route or state change benefits; follow the `react-view-transitions` skill's workflow.

| Change | Animation |
| --- | --- |
| Product card → detail (sheet on mobile, dialog on desktop) | Shared-element morph of the card image into the sheet's media (`name="product-<id>"`); sheet rises with `spring.sheet` / `--dur-sheet`, `--ease-drawer`; backdrop fades. Closing morphs back into the card |
| Category tab tap | Smooth scroll to the section; the active pill indicator slides (shared `name="category-indicator"`); no content animation |
| Scroll-spy updates the active category | Indicator slides `--dur-base`; the bar auto-scrolls the active pill into view |
| Language switch EN ↔ AR | Quick cross-fade of the content (`--dur-base`); no sliding (direction flips, so slides would look wrong) |
| Admin page changes | No route animation (used all day: speed over flourish); only Suspense reveals |
| Admin side panel / edit drawer | Slides 24px from the inline-end edge + fade, `--dur-panel`; mirrors in RTL |
| Browser back/forward | No typed transition; only untyped shared morphs play. This is accepted |

**RTL:** every horizontal translate uses a direction multiplier (`--dir: 1` in LTR, `-1` in RTL; `translateX(calc(24px * var(--dir)))`) so motion mirrors with the layout.

## Step 4 — Component motion catalogue

| Component | Motion |
| --- | --- |
| Buttons, cards, chips | `:active { transform: scale(0.97) }`, `--dur-press`, `--ease-out`; hover lift only under `@media (hover: hover) and (pointer: fine)` |
| Menu first load | Skeleton → content cross-fade via a `<ViewTransition>` around `<Suspense>`; banner and first visible cards fade + rise 8px with a ≤ 40ms stagger, total ≤ 300ms. Content is readable immediately; nothing waits on the animation |
| Header | Collapses on scroll by fading the branch subtitle and scaling the logo with `transform`; never animate height |
| Sticky category bar | Becomes glass when stuck (background opacity + `backdrop-filter`, `--dur-base`); sliding active indicator |
| Banner carousel | 1:1 swipe tracking with momentum and snap (`gestures`); autoplay, if used, cross-slides every ≥ 6s and stops on touch, on hover and under reduced motion; dots animate width via `transform: scaleX` |
| Offer row | Horizontal scroll with snap; no autoplay |
| Product detail sheet | 1:1 drag, velocity hand-off, snap points (half / full), swipe down to dismiss, rubber-band at the top (`gestures` + `apple-design`) |
| Media gallery in detail | Swipe with 1:1 tracking + momentum; video poster → video cross-fade when it can play |
| Sold-out state | Image desaturates and dims via `filter`/opacity, `--dur-fast`; no animation on first render |
| Offer terms sheet, dialogs, dropdowns | Scale 0.96→1 + fade from the trigger (`transform-origin` at the trigger), `--dur-base`; exit `--dur-fast` |
| "Review us on Google" button | Press feedback only; no pulsing or attention loops |
| Admin sold-out / availability toggle | Instant optimistic switch (`--dur-fast` thumb slide), toast on failure with the toggle reverting smoothly |
| Admin drag-to-reorder (products, categories, banners) | Lifted item scales 1.02 with a soft shadow pseudo-element; siblings shift with layout animation `spring.ui`; drops settle with `spring.ui`; keyboard reordering animates the same way |
| Admin tables | Row updates flash a soft `--warning`/`--success` tint that fades over 600ms; no row slide-ins |
| Price change in admin (default ↔ custom) | Old value fades up and out, new value in, `--dur-base`, `tabular-nums` |
| Toasts (Sonner) | Enter from the bottom on mobile and the bottom-inline-end on desktop, swipe to dismiss; max 3 stacked |

## Step 5 — Reduced motion, transparency and contrast

Add globally:

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(*), ::view-transition-new(*), ::view-transition-group(*) {
    animation-duration: 0s !important; animation-delay: 0s !important;
  }
  *, *::before, *::after { scroll-behavior: auto !important; }
}
```

- With reduced motion: replace slides, morphs, springs and carousel autoplay with short opacity cross-fades (≤ 200ms) or nothing. Keep colour/opacity feedback. Category taps jump instead of smooth-scrolling.
- `prefers-reduced-transparency: reduce` → solid header and category bar, no blur.
- `prefers-contrast: more` → solid surfaces and visible borders.
- In JS use Motion's `useReducedMotion()` and pass static values.

## Step 6 — Performance budget for motion

- 60fps on a mid-range Android over weak Wi-Fi (hospital and mall branches): only composite properties; no animating `width`, `height`, `top`, `left`, `margin`, `box-shadow` (fade a pseudo-element's shadow instead).
- `backdrop-filter` only on the header and category bar, with blur ≤ 16px.
- No animation may delay LCP: the first banner or product image is visible at first paint and the entrance plays on top.
- Motion library: CSS + View Transitions first; `motion` (Framer Motion) only for gestures, springs and layout animations, loaded lazily in client components. The public menu's JS stays small.
- INP stays < 200ms: no main-thread work during press feedback or scroll-spy (use `IntersectionObserver`, not scroll handlers).

## Step 7 — Review before finishing

1. Play every new animation at 0.25× speed (DevTools Animations panel) and check origin, sync, and that nothing jumps.
2. Interrupt it mid-way (tap again, swipe back, close the sheet mid-drag) and check it reverses smoothly from where it is.
3. Switch to Arabic and check every horizontal motion mirrors.
4. Turn on reduced motion and check that nothing slides, bounces or autoplays.
5. Review the changed files against `.claude/skills/review-animations/STANDARDS.md` (flag by default; approval is earned), and report findings in the `emil-design-eng` Before | After | Why table.
