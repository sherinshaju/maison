---
name: maison-testing
description: Testing rules for the MSM QR digital menu (Maison) — what must be tested (effective branch price and inheritance, visibility rules, sold-out isolation, offer/banner scheduling and priority in Asia/Dubai, permissions and branch isolation, audit entries, cache revalidation, English/Arabic RTL, QR URLs), tools (Vitest + Testing Library + MSW, Playwright, pgTAP), file layout, test data, coverage targets and the CI gate, mapped to the spec's acceptance criteria. Use when writing or changing any feature, fixing a bug (write the failing test first), or setting up CI.
---

# Testing for the MSM menu

A feature is not done until its tests pass. Bugs get a failing test before the fix. The release is not done until every acceptance criterion in spec §22 has a passing test or a signed-off manual check.

## Tools

| Layer | Tool | Lives in |
| --- | --- | --- |
| Pure logic (effective price, fils/AED conversion, schedule windows, offer ordering, slug rules, yup schemas, formatters) | **Vitest** | next to the file: `price.ts` + `price.test.ts` |
| Components and hooks (forms, cards, pricing table, states) | **Vitest + Testing Library** (`@testing-library/react`, `user-event`) + **MSW** to mock `/api/*` and RTK Query | `Component.test.tsx` next to the component |
| Route handlers and server actions | Vitest against a local Supabase (or mocked clients for pure units) | `src/app/api/**/route.test.ts`, `features/**/actions.test.ts` |
| Database security and the public menu function | **pgTAP** via `supabase test db` (see `maison-supabase-security`) | `supabase/tests/*.sql` |
| End-to-end flows | **Playwright** (Chromium + WebKit, plus iPhone and Pixel mobile projects) | `e2e/*.spec.ts` |
| Accessibility | `@axe-core/playwright` on the menu (EN and AR) and key admin pages | inside the e2e specs |
| Visual regressions (later) | Playwright screenshots of the menu in EN and AR | `e2e/visual/` |

## Must-test list (never ship without these)

1. **Effective price:** custom price wins; no override → default; changing the default updates branches without overrides and leaves custom prices untouched; "reset to default" clears the override; prices never go through floats (table-driven tests including `0.10 + 0.20` style cases).
2. **Visibility (pgTAP on `api.public_branch_menu`):** draft/archived products hidden; unassigned hidden; inactive branch returns nothing; inactive category hidden; sold-out hidden or flagged per setting; categories without visible products hidden; English fallback when an Arabic translation is missing.
3. **Sold-out isolation:** marking a product sold out at branch A doesn't change branch B or the global status.
4. **Shared content:** editing a product's name/description/media shows at every assigned branch and doesn't touch branch prices, availability or order.
5. **Scheduling:** offers/banners exactly at `start_at` (shown), one second before (hidden), at `end_at` (hidden); null `end_at`; Dubai vs UTC boundaries (freeze time with `vi.setSystemTime`, assert in Asia/Dubai); overlapping offers ordered by priority rule.
6. **Scope:** global offer with no branch rows → all active branches; global with selected branches → only those; branch-specific → only its branch.
7. **Permissions (pgTAP + route tests):** Branch Manager A can't read or change branch B; Staff can toggle availability but not prices; Branch Manager can't edit global product fields; users without `pricing.edit_default` can't change base price; anon has no table access; actions needing MFA reject `aal1`.
8. **Audit:** every price change, assignment, sold-out toggle, offer/banner publish, branch status change and permission change writes exactly one audit row with old and new values and the acting user.
9. **Cache revalidation:** each mutation calls the right `revalidateTag` set (unit test with the revalidation helper mocked).
10. **Forms:** each yup schema (valid, each invalid field, price formats, `end_at > start_at`, Google URL allow-list); server rejects what the client would reject; input survives an error.
11. **Errors and states:** each `AppError` code renders the right message; unknown branch slug → 404/"menu unavailable"; loading, empty, error and success states for every data component.

## End-to-end flows (Playwright, run on every pull request)

- Scan URL `/<branch>` for each seeded branch → correct branch name, prices, banners and offers.
- Open a product → detail sheet → gallery and video fallback → close.
- Category bar: tap scrolls to the section; scroll updates the active pill.
- Switch to Arabic → `dir="rtl"`, Arabic names, layout mirrored, prices correct; switch back.
- "Review us on Google" opens the branch's review URL in a new tab.
- Admin: Menu Manager creates a product (EN + AR, image) → assigns to two branches → sets a custom price on one → both public menus show the right prices.
- Admin: Branch Manager marks a product sold out → their menu updates within seconds; the other branch is unchanged.
- Admin: schedule a banner for one branch → appears only there and only within its window.
- Admin: Super Admin deactivates a branch → its menu shows "unavailable"; history and audit remain.
- QR: download PNG/SVG for a branch; decoded URL equals the branch's permanent URL.
- Admin routes redirect anonymous users to login; public pages never expose admin data.
- Mobile (375px): menu, sheets and admin availability screen work one-handed.

## Test data

- Factories in `test/factories/` (`makeBranch`, `makeProduct`, `makeCategory`, `makeOffer`, `makeBanner`, `makeUser({ role, branches })`) with sensible defaults; never real staff emails.
- Seed a local Supabase with `supabase/seed.sql`: the 7 branches (placeholder names until MSM confirms), a few categories and products with EN/AR content, mixed default/custom prices, one sold-out item, global and branch offers/banners (past, current, future), and one user of each role (Branch Managers on different branches).
- Freeze time in schedule tests, always asserting in Asia/Dubai.

## Coverage and CI gate

- Coverage targets: **pricing, visibility, scheduling and permission code ≥ 95% lines**; overall ≥ 80%.
- CI on every pull request (GitHub Actions): install → lint (incl. `max-lines: 300`) → type-check → Vitest with coverage → `supabase test db` → Playwright against a preview build. Any failure blocks the merge.
- Flaky tests are fixed or quarantined within a day, never ignored.

## Writing good tests

- Test behaviour the user sees (roles, labels, text), not implementation details. Query by accessible names, in both languages where it matters.
- One reason to fail per test; descriptive names: `it('keeps the custom price when the default price changes')`.
- No real network: MSW for HTTP, local Supabase.
- Keep test files under 300 lines too; split by behaviour.
