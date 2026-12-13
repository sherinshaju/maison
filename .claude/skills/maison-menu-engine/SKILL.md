---
name: maison-menu-engine
description: Core menu domain logic for the MSM QR digital menu — central catalogue vs branch overrides, effective branch price (custom price or default), branch assignment and availability (sold out), product and category visibility rules, global vs branch-specific offers and banners, scheduling with start/end times in Asia/Dubai, overlapping priorities, the public menu query, cache invalidation on publish, permanent branch URLs and QR codes, audit entries, and AED money formatting. Use for any work that touches products, categories, branches, prices, availability, offers, banners, QR codes or what the public menu shows.
---

# Menu engine

The menu engine decides what each branch's QR menu shows. All of it runs on the server (Postgres functions and server code). The browser only displays the result. Pair with `maison-supabase-security` (roles, RLS), `maison-testing` (must-test list) and the spec in `docs/spec/msm-qr-menu-prd.md` (sections 4–12 and 18).

**Core principle:** one central catalogue, seven (or more) independent branch menus. Never copy a product per branch.

## 1. Data model (three separate states)

| State | Where | Who changes it |
| --- | --- | --- |
| Global status (`draft` / `active` / `archived`) | `products.status` | Super Admin, Menu Manager |
| Branch assignment | `branch_products` row exists with `is_assigned = true` | Super Admin, Menu Manager |
| Branch availability (sold out) | `branch_products.is_available` | Branch Manager (own branches), Staff if permitted |
| Branch price override | `branch_products.custom_price` (nullable) | Branch Manager if permitted, Super Admin |

- `branch_products` has `unique (branch_id, product_id)`.
- Shared content (name, description, media, translations) lives only on the product. Updating it must never touch `custom_price`, `is_available` or `display_order` in `branch_products`.
- Branches, products, offers and banners are archived or deactivated, never hard-deleted (history and audit stay intact).

## 2. Effective price

```sql
coalesce(bp.custom_price, p.base_price) as effective_price,
(bp.custom_price is not null)          as has_custom_price
```

- `base_price` and `custom_price` are `numeric(10,2)` in AED. Never `float`/`real`.
- In TypeScript, convert to integer **fils** (`Math.round` is never applied to floats from the DB: parse the numeric string) for any arithmetic; keep display formatting in one helper.
- Changing `base_price` flows to every branch without an override automatically (no write to `branch_products`).
- "Reset to default" sets `custom_price = null`; it never copies the default into `custom_price`.
- Bulk actions (apply default to selected branches, set price for selected branches) run in one transaction and write one audit entry per changed row.
- The admin pricing table shows per branch: assigned, default price, branch price, "Default" / "Custom" chip, availability, last updated (and by whom).

## 3. Product visibility on a branch menu

A product appears only when **all** are true:

1. `products.status = 'active'`
2. A `branch_products` row exists for the branch with `is_assigned = true`
3. The branch is `active`
4. The product's category is active and, if `branch_categories` is used, visible for that branch
5. `is_available = true` — **or** the menu setting `show_sold_out = true`, in which case it shows with a "Sold out" state and no add/feature emphasis

Categories show only if they contain at least one visible product for that branch, unless the admin enabled "show empty categories".

## 4. Offers and banners

- `scope = 'global'`: appears at all active branches, or only at those in `offer_branches` / `banner_branches` when rows exist (decide one rule in the architecture plan and test it).
- `scope = 'branch'`: appears only at its listed branch(es).
- Shown only when `status = 'active'` **and** `start_at <= now() < end_at` (a null `end_at` means no end).
- Ordering: offers by `display_priority` (higher first), banners by `display_order` (lower first); ties by `start_at` desc, then id (architecture plan D13); cover it with tests.
- Branch Managers can create `scope = 'branch'` content for their own branches only, and only with the permission.
- **Display-only offers never change the price shown on a product.** Show the offer terms clearly. Price-changing offers are out of scope until pricing rules are approved.

## 5. Scheduling and time

- Store all timestamps as `timestamptz` (UTC). Business time zone is **Asia/Dubai** (UTC+4, no DST). Admin date pickers enter and show Dubai time.
- Scheduled content needs no cron to "switch on": the public query filters by `now()`. But cached pages must expire at the next boundary: set `revalidate` to the seconds until the nearest upcoming `start_at`/`end_at` for that branch (capped, e.g. 300s), or tag-revalidate from a scheduled job.

## 6. The public menu query (single source of truth)

- One database function, e.g. `api.public_branch_menu(branch_slug text, locale text)`, returns everything the customer page needs: branch info (name, address, phone, maps URL, review URL), active banners, active offers, visible categories in order, visible products with `effective_price`, availability, primary media, dietary labels, allergens, translations for `locale` with English fallback.
- It applies sections 3–5 itself, so the visibility rules live in exactly one place and are tested with pgTAP.
- It returns nothing (→ `notFound()` / an "unavailable" page) when the branch slug is unknown or inactive.
- The Next.js page calls it from a Server Component, cached with `unstable_cache`/`'use cache'` tagged `menu:<branch_id>` (check the current Next.js caching API before implementing).

## 7. Publishing and cache invalidation

Every admin write that can change a public menu revalidates the affected tags **after** the transaction commits:

| Change | Revalidate |
| --- | --- |
| Product content, media, status, base price, category | every branch the product is assigned to |
| `branch_products` row (price, availability, order) | that branch |
| Offer / banner create, edit, status | its branches (all branches for unrestricted global) |
| Branch details, review URL, status | that branch |
| Category content or order | all branches |

Sold-out changes must be visible on the public menu within seconds.

## 8. Branch URLs and QR codes

- Each branch has a permanent `slug` (e.g. `galleria`, `bas-mall`, `reem-hospital`). The public URL is `https://<menu-domain>/<slug>`. Changing a slug is a Super Admin action that keeps the old slug as a redirect (`branch_slug_history`), so printed QR codes keep working.
- The branch is identified only from the URL. Never ask the customer to choose a branch.
- QR images are generated **server-side** from the public URL (PNG, SVG, print-ready PDF). "Regenerate" re-renders the image; it never changes the URL.
- The QR target URL may carry `?src=qr` so scans can be counted separately from shared links.

## 9. Audit

Write an `audit_logs` row (user, action, entity type and id, old values, new values, time) for: product create/edit/status, branch assignment, **every price change** (base and custom), sold-out toggles, offer and banner create/schedule/publish, branch activate/deactivate, user role and permission changes. Prefer database triggers so no code path can skip it; record the acting user from `auth.uid()`.

## 10. Formats (UAE)

- Money: `new Intl.NumberFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', { style: 'currency', currency: 'AED' })`. Decide with MSM whether prices show decimals (e.g. "AED 22" vs "AED 22.00") and use one helper `formatAED` everywhere.
- Dates and times in Asia/Dubai via `formatDate` / `formatDateTime` helpers in `lib/format/`.
- Phone stored E.164 (`+9715XXXXXXXX`), displayed `+971 5X XXX XXXX`.
- Digits in Arabic UI: decide Western (0–9) vs Arabic-Indic numerals with MSM; be consistent.
