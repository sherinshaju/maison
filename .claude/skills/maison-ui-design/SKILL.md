---
name: maison-ui-design
description: MANDATORY first step before ANY UI or front-end work on the MSM QR digital menu (Maison) — the customer-facing branch menu (mobile-first, English/Arabic RTL), the admin dashboard, components, layouts, styling and animation. Loads the Apple-style design skills and the mandatory maison-motion system, applies the MSM brand tokens, defines the public menu and admin layouts, and ends with an accessibility, RTL, UX and motion review. Use whenever you are about to write or change JSX, CSS, Tailwind classes, or design a screen.
---

# Maison UI design (run before every UI task)

This skill is the gate for all UI work on the MSM QR menu and admin. Follow the steps in order.

## Step 1 — Load the design skills

Invoke these with the Skill tool before writing any UI code (skip one only if it is already loaded this turn):

1. `apple-design` — fluid, physical motion, springs, materials, typography, reduced motion, Apple's design principles.
2. `emil-design-eng` — polish details: press states, easing curves, durations, popover origin, stagger, review table format.
3. `frontend-design:frontend-design` — distinctive, non-generic visual direction (if available in the session).
4. `maison-motion` — **mandatory, every UI task.** Motion tokens, transitions and the component motion catalogue.

Pull in when relevant:
- `react-best-practices` — any React/Next.js component or data fetching.
- `maison-menu-engine` — anything showing prices, sold-out states, offers or banners.

These skills open with a fixed "Initial Response" line when invoked without a question. Ignore that line here: you are invoking them for their guidance, not to chat.

## Step 2 — Apply the brand (never improvise new tokens)

> **Source:** MSM's reference designs (13 Dec 2026); client colours 15 Dec 2026: base `#F9F9F7`, accent `#88B799` (owner: accent, keep the deep green). Real logo files and a formal brand guide may still refine the values; change them here and in `src/app/styles/tokens.css` only — no component holds a raw colour.

**Feel:** an Arab maison café and patisserie: deep green and warm gold on cream, classic serif headings, generous spacing, real food photography as the hero. Premium through restraint, never glitter.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--brand` (maison green) | `#0E3B2C` | `#88B799` | Header, sidebar, primary buttons, active category |
| `--brand-deep` | `#082A1F` | `#06150F` | Hero overlay, pressed states, admin sidebar gradient end |
| `--brand-contrast` | `#F9F9F7` | `#06150F` | Text on `--brand` |
| `--gold` | `#B8914F` | `#D4B072` | Logo lines, thin dividers, featured/offer badges, focus ring |
| `--gold-soft` | `#EADCC0` | `#3A3020` | Gold tints, selected chips |
| `--sage` (client accent) | `#88B799` | `#88B799` | Accent fills, hover borders, rules, icons on green. Never text on a light ground (2.1:1) |
| `--sage-soft` | `#D7E5DB` | `#1E2D25` | Tinted chips and badges ("Favourite"), hover tints; brand text on it |
| `--bg` (off-white, client) | `#F9F9F7` | `#0F1412` | Page background |
| `--surface` | `#FFFFFF` | `#161C19` | Cards, sheets |
| `--surface-muted` | `#EEEEE8` | `#1F2622` | Tiles, skeletons, image placeholders |
| `--text` | `#1C2420` | `#F1ECE2` | Body text |
| `--muted` | `#5E6A63` | `#A7B0AA` | Descriptions, meta |
| `--border` | `#E3E3DA` | `#2A322E` | Card borders, dividers |
| `--success` | `#1E7A46` on `#E3F2E8` | — | Active, published |
| `--warning` | `#8A5A00` on `#FBF0D9` | — | Scheduled, custom price |
| `--danger` | `#A8261B` on `#FBE9E6` | — | Errors, sold out, archived |

- **Type:** display and body are separate (owner's call, 14 Dec 2026, replacing the Inter-only rule of 13 Dec). Display (headings, product names, brand lockup): **Marcellus** (Latin, one weight: never add `font-semibold`) and **Reem Kufi** (Arabic, 500); use the `display` utility or `h1`–`h3`. Body: **Inter** and **IBM Plex Sans Arabic** (400–700). All via `next/font/google` in `src/lib/fonts.ts`; the admin dashboard uses `fontStyle('en', 'plain')` and stays Inter throughout. Arabic body ~1 step larger, line-height 1.75. Scale: hero headline 34 → 60 display, section title 28 → 34 display, product name 17 display, body 14/400 (1.55), price 15/600 `tabular-nums`, meta 12–13/500, admin label 13/500.
- **Contrast rules (measured 14 Dec 2026):** `--gold` text on `--brand` is 4.28:1, so small text on green uses `--gold-soft` (9.2:1); gold stays for icons, rules and borders. `--gold` on cream is 2.59:1: never use it for text or for an icon that carries meaning on its own. The focus ring is `--brand` on light surfaces and gold on dark ones: put the `on-dark` utility on green containers (and `on-light` on a light card inside one).
- **Radius:** cards 16px, tiles 14px, images inside cards 12px, buttons and inputs 12px, pills fully rounded.
- **Shadows:** cards: 1px `--border`, no shadow; elevated (sheets, dialogs, sticky bar, active tile): `0 1px 2px rgb(8 42 31 / .06), 0 12px 32px rgb(8 42 31 / .14)`.
- **Gold lines:** thin 1px gold rules beside the logo and as section dividers echo the reference; use sparingly (header, section headings, receipts-style terms).
- **Glass:** sticky category bar: translucent `--bg` + `backdrop-filter: blur(16px) saturate(140%)`, solid under `prefers-reduced-transparency`.
- **Motion:** tokens and catalogue in `maison-motion`. Every pressable scales to 0.97; respect `prefers-reduced-motion`.
- **Imagery:** real MSM photography (CC0 demo photos until MSM supplies theirs), `next/image`, AVIF/WebP, explicit `sizes`. Products without a photo use the text-led row (no image box); favourites without a photo use the green plate with the arch motif. The monogram placeholder is only for banners and galleries.
- **Icons:** Lucide, 1.5px stroke, in gold or green; category tiles may use a photo with an icon + label beneath (reference).

## Step 3 — Customer menu layout (spec §10)

Mobile first (375px). From 1024px it becomes a wide layout: full-bleed hero, a sticky category rail beside the sections, and product rows in two columns (owner's call, 14 Dec 2026).

1. **Header:** MSM logo, branch name, language switch (EN | ع). Compact; collapses on scroll.
2. **Banner carousel:** active banners for this branch; swipeable, dots, no autoplay with sound, autoplay off or slow (≥ 6s) and paused on touch and under reduced motion. Images are cropped by the art-directed ratio, never stretched.
3. **Offers:** horizontal row of offer cards (title, short description, badge, "Terms" link opening a sheet). Display-only offers never alter product prices.
4. **Sticky category bar:** horizontally scrollable pills with a sliding active indicator, synced to scroll position (scroll-spy); tapping scrolls to the section. Touch targets ≥ 44px.
5. **Product list** per category: `ProductCard` = image or video thumbnail (play icon), name, short description (2 lines max), effective branch price, dietary icons, "Featured" badge, "Sold out" state (dimmed image, label, price kept visible or hidden per MSM setting).
6. **Product detail:** bottom sheet on mobile (full-screen-able), dialog on larger screens: media gallery (swipe), full description, allergens, dietary labels, price. Video: muted, `playsInline`, controls, poster image, fallback image if it can't play.
7. **Branch information:** address, phone (tap to call), Google Maps link, opening hours if supplied.
8. **"Review us on Google" button:** prominent near the end and in the footer; opens the branch's review URL in a new tab.
9. **Footer:** privacy notice link, small "Prices in AED" note.

States: skeleton for the whole menu on first load; "menu unavailable" page for unknown or inactive branches; an empty-category state never shows (categories without visible products are hidden).

## Step 4 — Arabic and RTL

- `dir="rtl"` and `lang="ar"` on `<html>` for Arabic; layouts mirror via logical properties; carousels and the category bar scroll from the right; swipe directions mirror; chevrons flip.
- Prices: keep "AED" placement and numeral style consistent with the decision recorded in `maison-menu-engine` §10; wrap mixed-direction strings in `<bdi>`.
- Never show machine-translated text. If an Arabic translation is missing, fall back to English for that field only.
- Check every screen in both languages before finishing.

## Step 5 — Admin dashboard

- Users are non-technical marketing and branch staff: plain labels, no jargon, confirmations for destructive actions, undo where cheap.
- Layout: sidebar with the 14 sections from spec §3.2 (collapses to a drawer on mobile); top bar with the current branch scope (for Branch Managers) and the user menu. Hide sections the user's role can't access.
- Dashboard: summary `StatCard`s (spec §3.1) and recent updates.
- Tables: `DataTable` with search, filters in the URL, bulk actions, sticky header; status via `StatusChip` (Draft, Active, Scheduled, Expired, Archived, Sold out, Custom price).
- Branch pricing table (spec §7.3): branch, assigned toggle, default price, branch price (inline edit), Default/Custom chip, availability toggle, last updated; bulk "apply default" and "set price".
- Forms: English and Arabic fields side by side (`TranslationFields`); media via `MediaPicker` with preview; schedule fields show Dubai time explicitly.
- Branch Managers get a fast "Availability" screen: big touch-friendly sold-out toggles for their branch, usable one-handed on a phone during service.
- "Preview menu" opens the branch's public menu (including scheduled content preview where supported).

## Step 6 — UX rules

- Every screen answers: where am I, what can I do, how do I get back.
- Prices are always the effective branch price; never show the default price to customers.
- Skeleton loaders, never blank screens. Admin empty states suggest the next step ("No products yet — Add product").
- Touch targets ≥ 44px, visible focus rings, labelled fields, contrast AA or better, text resizable to 200% without breaking the layout.

## Step 7 — Review before you finish

1. Run the `web-design-guidelines` skill on the files you changed and fix what it finds.
2. Review your own diff in the `emil-design-eng` Before | After | Why table format.
3. Run the `maison-motion` Step 7 review (slow-motion playback, interrupt test, reduced motion, RTL mirroring).
4. Check at 375px, 768px and 1440px, in English and Arabic, light and dark (if dark is in scope), with reduced motion on.
5. Lighthouse on a branch menu page: 90+ on Performance, Accessibility and Best Practices.
