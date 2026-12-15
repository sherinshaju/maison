# MSM QR Menu — User Stories and Build Plan

Source: `docs/spec/msm-qr-menu-prd.md` · Architecture: `docs/architecture/architecture-plan.md`.
Personas and format: `ux-research-stories` skill. Status: all phases approved by the project owner (13 Dec 2026).

## Design direction (from the client reference images, improved)

| Reference | Decision | Why |
| --- | --- | --- |
| Deep green header, gold accents, cream background, serif display type, "M" monogram, "The Art of the Blend" | Kept as the brand system (tokens in `maison-ui-design`) | It's MSM's look; real logo files replace the placeholder monogram |
| Branch **dropdown** on the customer menu | Replaced by a branch **pill** that opens branch info (address, phone, map, review) | Spec §18.4: the branch comes from the QR URL; a switcher lets guests see the wrong prices |
| Category tiles grid | Kept as the first view; a compact sticky pill bar takes over once the guest scrolls into the products | Tiles are inviting at the top, pills are faster while browsing |
| "Our Favourites" list | Featured products section above the full menu | Matches `is_featured` |
| "Rate your experience" card | Google review card + footer button | Spec §11 |
| Banner arrows on tablet | Swipe + dots on touch; arrows only with a fine pointer | Arrows are small targets on phones |
| Admin: dark green sidebar, stat cards, branch cards with Edit · Menu · QR, offers, categories, latest products, media, QR preview | Kept; the dashboard is role-aware (Branch Managers see their branches and a quick availability panel) | Non-technical staff need the next action on the first screen |

UX principles: one primary action per screen, plain words, effect shown before saving ("affects 7 branches"), every list has search, every destructive action confirms, everything works one-handed on a phone, everything mirrors in Arabic.

## Epics and stories

IDs are used in tests (`maison-testing`). Each story's acceptance criteria are in Given/When/Then in the test files; the key checks are listed here.

### E1 Foundation (Phase 1)
- **S1.1** As a Super Admin, I sign in with email + password and MFA, so only I can control the platform. ✓ wrong password shows a plain error; ✓ `/admin` redirects to login when signed out; ✓ sign-up is impossible.
- **S1.2** As a Super Admin, I see a dashboard of branches, products, categories, offers, banners and scans, so I know the state at a glance. ✓ numbers match the database; ✓ Branch Managers see only their branches.
- **S1.3** As any admin, I only see the sections my permissions allow. ✓ hidden in the sidebar and refused by the server.

### E2 Menu management (Phase 2)
- **S2.1** Menu Manager creates a product in English and Arabic with image, labels, allergens, price, as a draft, then publishes it. ✓ English required, Arabic warned; ✓ draft never appears on menus.
- **S2.2** Menu Manager creates, edits and reorders categories (drag or keyboard). ✓ order shows on every menu.
- **S2.3** Menu Manager assigns a product to all or selected branches. ✓ unassigned products never appear.
- **S2.4** Super Admin / Branch Manager (if permitted) sets a branch price, sees Default vs Custom, and resets to default. ✓ default change doesn't touch custom prices; ✓ audit row per change.
- **S2.5** Branch Manager or Staff marks a product sold out for their branch in ≤ 3 taps. ✓ other branches unchanged; ✓ menu updates within seconds.
- **S2.6** Menu Manager uploads images/videos to the media library, sees where each is used, can't delete media in use.
- **S2.7** Super Admin creates, edits and deactivates branches (name EN/AR, slug, code, contact, Maps and review links). ✓ deactivated branch menu shows "unavailable", history kept.

### E3 Promotions (Phase 3)
- **S3.1** Menu Manager publishes an offer globally, to selected branches, or (Branch Manager, if permitted) to their branch, with schedule and terms. ✓ shows only in its window and branches; ✓ never changes product prices.
- **S3.2** Same for banners with order and optional link. ✓ expired banners disappear without anyone acting.

### E4 Customer QR menu (Phase 4)
- **S4.1** Guest scans the QR and sees the right branch's menu in under 2 seconds, in English, with a one-tap switch to Arabic (RTL).
- **S4.2** Guest browses categories (tiles, then sticky pills with scroll-spy) and sees effective branch prices, labels, sold-out and featured states.
- **S4.3** Guest opens a product to see photos/video, full description and allergens in a sheet, and closes it by swiping down.
- **S4.4** Guest sees current offers and banners for that branch, with terms.
- **S4.5** Guest opens branch info (address, call, directions) and the Google review page.
- **S4.6** As a café guest with one hand free, I search the branch menu by dish, drink, ingredient, category or dietary label, so I find an item without scrolling every category. Entry: a search field under the hero and a search icon in the header (always reachable). ✓ results show this branch's effective prices and sold-out states (filters the menu already loaded: no request, no new cache, the query is never logged — PDPL); ✓ every word must match, names ranked first, sold-out last; ✓ Arabic matches without diacritics or hamza and with ه/ة, ي/ى; ✓ empty query shows category chips; ✓ no results shows a plain message and "Clear search"; ✓ the query is kept after opening a result and coming back; ✓ EN + AR, RTL. Tests: `src/features/public-menu/utils/search.test.ts`.

### E5 QR, analytics, controls (Phase 5)
- **S5.1** Super Admin downloads each branch's QR as PNG/SVG/PDF; it always encodes the permanent URL.
- **S5.2** Admins see scans by branch and date, top categories/products, offer/banner views, device split; export CSV.
- **S5.3** Super Admin / Menu Manager reads the audit log filtered by branch, user, entity and date.
- **S5.4** Super Admin invites users, assigns role and branches, edits role permissions.
- **S5.5** Super Admin changes menu settings (show sold-out, show empty categories, price decimals).

### E6 Launch (Phase 6)
Data entry, price verification per branch, QR and review-link checks, training, branch-by-branch rollout (project tasks, not code).

## Build order inside this repo

1. Memory, stories, tokens (this document) → 2. SQL migrations + seed → 3. Foundation (fonts, tokens, i18n, shared UI) → 4. Customer menu → 5. Admin auth + shell + dashboard → 6. Catalogue, branches, pricing, availability → 7. Offers, banners, media, QR, reviews, analytics, users, audit, settings → 8. Verification in EN/AR at 375/768/1440.
