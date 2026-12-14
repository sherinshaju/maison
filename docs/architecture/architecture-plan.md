# MSM QR Digital Menu — Architecture Plan

**Status:** v1.0 draft, 13 Dec 2026. Source of truth for how the system is built.
**Requirements:** `docs/spec/msm-qr-menu-prd.md` (section numbers below as "spec §n").
**Change rule:** if a feature doesn't fit this plan, update this file first (in the same pull request) and say why.

Detailed rules live in the project skills; this plan names the decisions and the structure, and the skills say how to apply them:
`maison-code-standards` · `maison-menu-engine` · `maison-supabase-security` · `maison-app-security` · `maison-ui-design` · `maison-motion` · `maison-testing` · `maison-observability` · `maison-content` · `analytics-tracking`.

---

## 1. Decisions at a glance

| # | Decision | Choice | Status |
| --- | --- | --- | --- |
| D1 | Product scope | Menu only; no ordering, payments, POS, customer accounts | Spec default, MSM to confirm (spec §23) |
| D2 | Apps | One Next.js codebase with two route groups: public menu and admin | Decided |
| D3 | Backend | Supabase (Postgres, Auth, Storage) + Next.js route handlers / server actions | Decided (spec §19 recommendation) |
| D4 | Hosting | Vercel (preview + production); Supabase project per environment | Decided |
| D5 | Languages | English (default) + Arabic (RTL) for the customer menu; admin UI English first, Arabic content fields everywhere | MSM to confirm EN+AR |
| D6 | Menu URLs | `https://<menu-domain>/<branch-slug>` (English), `https://<menu-domain>/ar/<branch-slug>` (Arabic); QR codes point to the English URL + `?src=qr`, guests switch language in the menu | Decided; domain from MSM |
| D7 | Text storage | All translatable text lives in `*_translations` tables (English row required, Arabic optional); base tables hold no display text | Decided (refines spec §17) |
| D8 | Money | `numeric(10,2)` AED in Postgres; integer fils in TypeScript; one `formatAED` helper | Decided; decimals shown on menu: MSM to confirm |
| D9 | Time | `timestamptz` (UTC) in storage; business time zone Asia/Dubai | Decided |
| D10 | Authorization | Permission keys attached to roles (editable by Super Admin) + branch scope via `user_branches`; enforced in RLS and again in server code | Decided |
| D11 | Public data access | `anon` has no table grants; the menu is read through one SQL function `api.public_branch_menu` called from Server Components and cached | Decided |
| D12 | Offer scope | `global` with no branch rows = all active branches; `global` with branch rows = those branches; `branch` = its branch rows (1+) | Decided |
| D13 | Overlaps | Offers sorted by `display_priority` desc, banners by `display_order` asc; ties by `start_at` desc, then `id`; all active items show (carousel/row) | Decided |
| D14 | Sold-out display | Setting `show_sold_out` (default **true**: shown dimmed with "Sold out") | Default chosen; MSM to confirm |
| D15 | Analytics | First-party events in Postgres, daily rollups; no third-party trackers, no cookies | Decided |
| D16 | QR codes | Generated server-side on demand from the permanent URL (PNG, SVG, print PDF); never encodes anything else | Decided |
| D17 | Admin auth | Email + password only, invite-only (no public sign-up); no two-step sign-in (owner decision 13 Dec 2026, migration 0008) | Decided |
| D18 | Adding admin users | Admins with `users.manage` add people with any role (Super Admin only by a Super Admin) and a temporary password from the Users screen, through `public.admin_create_user` (migration 0010): one transaction, permission and branch checks inside, no secret key on the app server. They must choose their own password on first sign-in (`/admin/set-password`, migration 0009). A forgotten password is replaced from Edit › "Set new temporary password" via `public.admin_set_temp_password` (migration 0012), which also signs the person out everywhere. Email invites remain optional and need `SUPABASE_SECRET_KEY` plus SMTP (owner decision 14 Dec 2026) | Decided |
| D18 | Display-only offers | Offers never change product prices in v1 | Decided (spec §8.3) |

---

## 2. System overview

```
 Guest phone ──QR──▶ Vercel (Next.js)
                       ├─ (menu)  /[locale]/[branch]   Server Components, cached per branch+locale
                       │           └─ api.public_branch_menu()  ──▶ Supabase Postgres
                       ├─ /api/events (scan/view events, rate-limited) ──▶ menu_scan_events
                       └─ (admin) /admin/*             Client UI (RTK Query) ──▶ route handlers / server actions
                                                           └─ permission + branch check → api.* functions / tables (RLS)
                                                           └─ revalidateTag(menu:<branch>) after commit
 Supabase: Postgres (RLS, pg_cron, audit triggers) · Auth (admins only) · Storage (media, qr, exports)
 Sentry (errors, traces) · Upstash Redis (rate limits) · Uptime monitor (each branch URL)
```

---

## 3. Tech stack

Pin exact versions at project setup (current stable at that time) and commit the lockfile.

| Concern | Choice |
| --- | --- |
| Framework | Next.js (App Router), React, TypeScript strict |
| Styling | Tailwind CSS with CSS-variable tokens (`app/styles/tokens.css`, `motion.css`); logical properties only |
| UI primitives | Radix UI primitives wrapped as local components in `src/components/ui` (dialog, sheet, select, switch, tabs, tooltip) |
| Icons | Lucide |
| Motion | CSS + React `<ViewTransition>`; `motion` for gestures, springs and layout animation (lazy-loaded) |
| i18n | `next-intl` (`localePrefix: 'as-needed'`, locales `en`, `ar`) |
| Admin data | Redux Toolkit + RTK Query (`baseApi` with feature `injectEndpoints`) |
| Forms | react-hook-form + yup (`yupResolver`), schemas shared with the server |
| Tables | TanStack Table inside the shared `DataTable` |
| Drag to reorder | dnd-kit (with keyboard support) |
| Toasts | Sonner |
| Dates | `date-fns` + `@date-fns/tz` (Asia/Dubai) |
| Supabase | `@supabase/supabase-js`, `@supabase/ssr`; Supabase CLI for migrations, types (`supabase gen types`), pgTAP |
| QR | `qrcode` (PNG/SVG) + `pdf-lib` (print PDF) on the server |
| Image processing | `sharp` on upload (re-encode, strip EXIF, WebP variants) + `next/image` |
| Rate limiting | Upstash Redis (`@upstash/ratelimit`) |
| Monitoring | Sentry Next.js SDK; uptime checks (Better Stack, UptimeRobot or similar) |
| Testing | Vitest, Testing Library, MSW, Playwright, `@axe-core/playwright`, pgTAP |
| CI | GitHub Actions; Vercel preview deployments per pull request |

---

## 4. Repository structure

```
/
├─ CLAUDE.md
├─ docs/
│  ├─ spec/msm-qr-menu-prd.md
│  ├─ architecture/architecture-plan.md      ← this file
│  ├─ ux/                                    ← per-screen notes (ux-research-stories)
│  └─ user-stories/
├─ messages/en.json, messages/ar.json
├─ supabase/
│  ├─ migrations/                            ← one change per migration, RLS in the same file
│  ├─ tests/*.sql                            ← pgTAP
│  └─ seed.sql
├─ e2e/
├─ test/factories/
└─ src/
   ├─ app/
   │  ├─ (menu)/[locale]/[branch]/{page,loading,error,not-found}.tsx
   │  ├─ (admin)/admin/
   │  │  ├─ login/, reset-password/, mfa/, forbidden/
   │  │  ├─ (dashboard)/layout.tsx              ← sidebar shell, session + role guard
   │  │  └─ (dashboard)/{page.tsx, products, categories, branches, branch-pricing, offers,
   │  │                  banners, media, qr-codes, reviews, analytics, users, audit-log, settings}/
   │  ├─ api/
   │  │  ├─ events/route.ts                    ← public, rate-limited
   │  │  ├─ health/route.ts
   │  │  └─ admin/**/route.ts                  ← RTK Query targets
   │  ├─ privacy/page.tsx
   │  ├─ robots.ts
   │  └─ global-error.tsx
   ├─ features/
   │  ├─ products/ categories/ branches/ branch-pricing/ availability/ offers/ banners/
   │  ├─ media/ qr-codes/ reviews-links/ analytics/ users-roles/ audit-log/ settings/
   │  └─ public-menu/
   │     each: {components, api, schemas, hooks, utils, types.ts, index.ts}
   ├─ components/ui/                          ← primitives (Button, Sheet, Switch, Card…)
   ├─ components/shared/                      ← DataTable, StatusChip, BranchSelector, PriceCell,
   │                                            MediaPicker, TranslationFields, ScheduleFields, ConfirmDialog
   ├─ lib/
   │  ├─ supabase/{env.ts, server.ts, browser.ts, proxy.ts, admin.ts(server-only, secret key)}
   │  ├─ auth/{session.ts, permissions.ts}
   │  ├─ errors/ (AppError, toAppError, codes)
   │  ├─ format/ (formatAED, fils helpers, formatDate, formatDateTime, formatPhoneAE)
   │  ├─ validation/ (shared yup pieces: aedPrice, slug, httpsUrl, googleUrl, locale)
   │  ├─ cache/ (tags, revalidateBranchMenu, revalidateAllMenus)
   │  ├─ analytics.ts (client event helper)
   │  ├─ ratelimit.ts
   │  └─ motion.ts
   ├─ store/ (store.ts, baseApi.ts)
   ├─ i18n/ (routing.ts, request.ts)
   ├─ proxy.ts                                ← Next.js 16 "proxy" (was middleware): session refresh, next-intl, /admin guard
   └─ types/database.ts                       ← generated by supabase gen types
```

Import rules: `app/` routes stay thin; features import each other only through `index.ts`; `(menu)` never imports admin features; `lib/supabase/admin.ts` is `server-only`.

---

## 5. Routing and URLs

| URL | What | Rendering |
| --- | --- | --- |
| `/<branch-slug>` | Branch menu, English | Server Component, cached (`menu:<branchId>`), streamed with `loading.tsx` |
| `/ar/<branch-slug>` | Branch menu, Arabic (`dir="rtl"`) | Same |
| `/<old-slug>` | Permanent redirect (308) to the current slug via `branch_slug_history` | Proxy (`src/proxy.ts`) lookup (cached) |
| `/<unknown or inactive>` | "Menu unavailable" page (404 status) | `notFound()` |
| `/privacy`, `/ar/privacy` | Privacy notice | Static |
| `/admin/login`, `/admin/mfa`, `/admin/reset-password` | Auth | Dynamic |
| `/admin/*` | Admin sections (spec §3.2) | Dynamic, `noindex`, `no-store` |
| `/api/events` | Analytics ingestion | Route handler |
| `/api/admin/*` | Admin data | Route handlers (permission-checked) |
| `/api/health` | Uptime | Route handler |

Branch slugs: lowercase `a-z0-9-`, unique, reserved words blocked (`admin`, `api`, `ar`, `en`, `privacy`, `_next`, `health`). Slug changes are Super Admin only and write the old slug to `branch_slug_history`.

---

## 6. Data model

All IDs `uuid` (`gen_random_uuid()`), all timestamps `timestamptz default now()`, `updated_at` maintained by trigger, `created_by`/`updated_by` = `auth.uid()`. Soft states instead of deletes for business records.

### Enums
`record_status`: `draft | active | archived` · `branch_status`: `active | inactive` · `publish_status`: `draft | active | inactive` (scheduled = active with a future `start_at`, derived) · `content_scope`: `global | branch` · `media_type`: `image | video` · `offer_type`: `percentage | fixed_amount | bogo | combo | special_menu | festive | announcement | custom` · `locale`: `en | ar`

### Organisation and access
| Table | Key columns | Notes |
| --- | --- | --- |
| `branches` | `slug` unique, `code` unique, `status`, `phone`, `email`, `google_maps_url`, `google_review_url`, `logo_media_id`, `timezone` default `Asia/Dubai`, `display_order` | Name/address in `branch_translations` |
| `branch_translations` | `branch_id`, `locale`, `name`, `address`, `opening_hours_text` | unique (`branch_id`, `locale`) |
| `branch_slug_history` | `branch_id`, `old_slug` unique, `changed_at` | Redirects for printed QR codes |
| `profiles` | `user_id` → `auth.users`, `full_name`, `status` (`active`/`disabled`) | No passwords here (Supabase Auth) |
| `roles` | `name` unique, `scope` (`global`/`branch`), `is_system` | Seeds: Super Admin, Menu Manager (global); Branch Manager, Staff (branch) |
| `permissions` | `key` PK, `description` | Seeded list (§9) |
| `role_permissions` | `role_id`, `permission_key` | PK both |
| `user_roles` | `user_id`, `role_id` | PK both |
| `user_branches` | `user_id`, `branch_id` | PK both; required for branch-scope roles |

### Catalogue
| Table | Key columns | Notes |
| --- | --- | --- |
| `categories` | `parent_id` null, `image_media_id`, `display_order`, `status` | |
| `category_translations` | `category_id`, `locale`, `name`, `description` | `en` required |
| `products` | `category_id`, `sku` null unique, `slug` unique, `base_price numeric(10,2) check (base_price >= 0)`, `status`, `is_featured`, `display_order` | No display text |
| `product_translations` | `product_id`, `locale`, `name`, `short_description`, `description` | `en` required |
| `dietary_labels` / `product_dietary_labels` | label `key`, icon, EN/AR names | Fixed list managed in Settings |
| `allergens` / `product_allergens` | allergen `key`, EN/AR names | Fixed list confirmed by MSM |
| `tags` / `product_tags` | `name` | Admin search/filter |
| `product_media` | `product_id`, `media_id`, `is_primary`, `display_order` | One primary per product (partial unique index) |

### Branch overrides
| Table | Key columns | Notes |
| --- | --- | --- |
| `branch_products` | `branch_id`, `product_id`, `is_assigned` default true, `is_available` default true, `custom_price numeric(10,2) null check (custom_price >= 0)`, `display_order null` | unique (`branch_id`, `product_id`); `updated_at`, `updated_by` |
| `branch_categories` | `branch_id`, `category_id`, `is_visible`, `display_order null` | Optional per-branch order/visibility |

### Promotions
| Table | Key columns | Notes |
| --- | --- | --- |
| `offers` | `offer_type`, `custom_type_label`, `media_id`, `start_at`, `end_at null`, `status`, `scope`, `display_priority` | `check (end_at is null or end_at > start_at)` |
| `offer_translations` | `title`, `short_description`, `description`, `terms` | `en` required |
| `offer_branches`, `offer_products`, `offer_categories` | join tables | Rule D12 |
| `banners` | `media_id`, `click_url null`, `start_at`, `end_at`, `status`, `scope`, `display_order` | Same checks |
| `banner_translations` | `title` (internal/alt), `alt_text`, `headline null` | |
| `banner_branches` | join | Rule D12 |

### Media, QR, settings
| Table | Key columns | Notes |
| --- | --- | --- |
| `media` | `storage_path`, `media_type`, `mime_type`, `file_size`, `width`, `height`, `duration_s`, `poster_media_id`, `variants jsonb`, `alt_text_en`, `alt_text_ar`, `tags text[]`, `uploaded_by` | Usage found via FKs (view `media_usage`) |
| `qr_codes` | `branch_id` unique, `target_url`, `version int`, `generated_at` | Images generated on demand (D16) |
| `settings` | single row: `show_sold_out`, `show_empty_categories`, `show_price_decimals`, `arabic_numerals`, `default_locale` | Super Admin only |

### Audit and analytics (schema `internal`, not exposed)
| Table | Key columns | Notes |
| --- | --- | --- |
| `audit_logs` | `actor_id`, `action`, `entity_type`, `entity_id`, `branch_id null`, `old_values jsonb`, `new_values jsonb`, `created_at` | Insert-only; written by triggers |
| `menu_scan_events` | `branch_id`, `event_type`, `product_id`, `category_id`, `offer_id`, `banner_id`, `source`, `locale`, `device_type`, `created_at` | No PII; partition or prune by month |
| `analytics_daily` | `day`, `branch_id`, `event_type`, `entity_id null`, `source`, `device_type`, `count` | Rolled up nightly by `pg_cron` |

### Indexes (minimum)
`branch_products (branch_id, is_assigned, is_available)`, `branch_products (product_id)`, `products (status, category_id, display_order)`, `*_translations (parent_id, locale)`, `offers (status, start_at, end_at)`, `banners (status, start_at, end_at)`, `offer_branches (branch_id)`, `banner_branches (branch_id)`, `user_branches (user_id)`, `user_roles (user_id)`, `menu_scan_events (branch_id, created_at)`, `audit_logs (entity_type, entity_id, created_at)`.

---

## 7. Core business logic

Defined in `maison-menu-engine`; implemented as:

| Function (schema `api`) | Purpose | Called by |
| --- | --- | --- |
| `public_branch_menu(branch_slug, locale)` | Whole menu payload for one branch (branch info, banners, offers, categories, products with `effective_price`, availability, media, labels, translations with EN fallback) applying every visibility and schedule rule | Public menu Server Component (cached) |
| `set_branch_price(branch_id, product_id, price)` / `reset_branch_price(…)` | Override / clear override | Admin pricing |
| `bulk_set_branch_prices(product_id, branch_ids[], price \| null)` | Bulk set or apply default | Admin pricing |
| `set_availability(branch_id, product_id, is_available)` | Sold out / available | Admin availability (Branch Manager, Staff) |
| `assign_product(product_id, branch_ids[], assigned bool)` | Branch assignment | Admin products |
| `reorder(entity, ids[], branch_id null)` | Display order for categories, products, banners | Admin |
| `next_schedule_boundary(branch_id)` | Seconds until the next offer/banner start/end for that branch | Cache revalidate calculation |

Every mutation function checks `private.has_permission` and `private.can_access_branch` inside, runs in one transaction, and lets audit triggers record the change. TypeScript mirrors only pure display logic (formatting, fils conversion); price and visibility decisions are never re-implemented in the client.

**Effective price:** `coalesce(custom_price, base_price)`. **Visibility:** spec §18.2 + D14. **Schedules:** `status = 'active' and start_at <= now() and (end_at is null or now() < end_at)`.

---

## 8. Caching and publishing

- Public menu data: fetched once per request path via the cached wrapper in `features/public-menu`, tagged `menu:<branchId>` and `menu:all`, keyed by branch + locale. Use the Next.js caching API current at setup (`'use cache'` + `cacheTag`, or `unstable_cache`); verify in the docs before building.
- Cache lifetime: the smaller of 300s and `next_schedule_boundary(branch)`, so scheduled content appears and expires on time even without an admin action.
- Every admin mutation revalidates after commit using the table in `maison-menu-engine` §7 (`lib/cache/revalidateBranchMenu`, `revalidateAllMenus`). Target: sold-out and price changes visible within a few seconds.
- Media files are immutable (new upload = new path), so CDN caching is long-lived.
- If revalidation fails after a successful write, the server logs and alerts (stale-menu risk) and the admin sees "Saved — the menu may take a few minutes to update".

---

## 9. Authentication and permissions

- **Login:** Supabase Auth email + password at `/admin/login`; sign-ups disabled; users added from Admin › Users with a temporary password via `public.admin_create_user` (D18), or by email invite when the secret key is configured; both set `user_roles`/`user_branches` and force a new password on first sign-in. TOTP MFA required for Super Admin (redirect to `/admin/mfa`), optional for others.
- **Guards:** `src/proxy.ts` redirects unauthenticated `/admin/*` requests; the dashboard layout loads the user's permissions and branches once per request; every route handler/server action calls `requirePermission(key)` and `assertBranchAccess(branchId)` (`lib/auth/permissions.ts`); RLS enforces the same in the database.
- **Default role → permission matrix** (Super Admin can edit; seeds in a migration):

| Permission | Super Admin | Menu Manager | Branch Manager | Staff |
| --- | :-: | :-: | :-: | :-: |
| `products.manage`, `categories.manage`, `media.manage` | ✓ | ✓ | | |
| `pricing.edit_default` | ✓ | ✓ | | |
| `pricing.edit_branch` | ✓ | ✓ | ✓* | |
| `availability.edit` | ✓ | ✓ | ✓ | ✓ |
| `offers.manage_global`, `banners.manage_global` | ✓ | ✓ | | |
| `offers.manage_branch`, `banners.manage_branch` | ✓ | ✓ | ✓* | |
| `branches.manage`, `qr.manage`, `users.manage`, `settings.manage` | ✓ | | | |
| `branches.edit_contact` | ✓ | | ✓* | |
| `analytics.view_all` | ✓ | ✓ | | |
| `analytics.view_branch` | ✓ | ✓ | ✓ | |
| `audit.view` | ✓ | ✓ | | |

✓* = granted by default but meant to be switched off per MSM's policy (spec "if permitted"). Branch-scope roles only ever act on their `user_branches`.

---

## 10. Media pipeline

1. Admin picks a file in `MediaPicker` → client checks type/size → requests a signed upload URL from `/api/admin/media/upload-url` (permission + path check).
2. Upload to Storage bucket `media` under `library/<uuid>.<ext>` (or `branches/<branch_id>/…` for Branch Manager banners).
3. `/api/admin/media/complete` verifies the real MIME type, runs `sharp` (re-encode, strip EXIF, WebP variants at 400/800/1600 px), stores dimensions and variants, creates the `media` row.
4. Videos: MP4 (H.264) only, size limit agreed with MSM, a poster image required (uploaded or extracted). No server transcoding in v1.
5. Public pages use `next/image` with the Supabase Storage host allowed in `images.remotePatterns`.
6. Deleting media in use is blocked; the UI lists where it's used and offers "replace everywhere".

---

## 11. QR codes

- `qr_codes` row per branch: `target_url = https://<menu-domain>/<slug>?src=qr`.
- `/api/admin/qr/<branchId>?format=png|svg|pdf` generates on demand (`qrcode`, error correction level Q, quiet zone 4, optional centred MSM mark only if it still scans at level Q), cached by `version`. PDF: A6/A5 table-card layout with branch name and "Scan for menu" in EN/AR.
- "Regenerate" bumps `version` (new artwork), never the URL. Slug changes keep the old URL working via redirects (§5).
- Launch check: decode every branch's QR in a test and compare with the expected URL.

---

## 12. Analytics

As in `analytics-tracking`: client sends events with `sendBeacon` to `/api/events` (yup + rate limit + ID ownership check, insert with the secret key); nightly `pg_cron` rollup into `internal.analytics_daily`; admin Analytics reads rollups through permission-checked routes; CSV export via a server route writing to the private `exports` bucket with a signed URL. Raw events kept 13 months.

---

## 13. Internationalisation

- `next-intl` with `messages/en.json` and `messages/ar.json`; locale from the URL for the menu, English for admin chrome.
- `<html lang dir>` set in the `[locale]` layout; fonts: one Latin and one Arabic family via `next/font` (final choice after MSM brand guidelines).
- Content from `*_translations`; `api.public_branch_menu` returns the requested locale with field-level English fallback.
- Admin forms show English and Arabic fields side by side (`TranslationFields`); publishing a product requires English; missing Arabic shows a warning chip, not a block (MSM may decide to require it before launch).

---

## 14. Errors, monitoring and logging

- `AppError { code, userMessage, status, retryable, referenceId }`; codes include `VALIDATION`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `MEDIA_IN_USE`, `UPLOAD_INVALID`, `UNEXPECTED`.
- API error shape `{ error: { code, message, referenceId? } }`.
- Sentry on client/server/edge, tags `app`, `branch`, `referenceId`; alerts and uptime per `maison-observability` (every branch URL monitored).

---

## 15. Security

Summary of `maison-supabase-security` and `maison-app-security`: RLS on every table, `anon` limited to `api.public_branch_menu`, permission + branch checks in server code, nonce CSP and security headers, invite-only admin with MFA, rate limits on login and events, upload validation and re-encoding, Google URL allow-list, secrets server-only, audit triggers, daily backups with a tested restore.

---

## 16. Testing and CI

Per `maison-testing`: Vitest (logic, components, routes), pgTAP (RLS and the public menu function), Playwright (menu EN/AR, admin flows, QR decode), axe. CI order: lint (incl. `max-lines: 300`) → type-check → Vitest + coverage → `supabase test db` → Playwright on the Vercel preview. Every spec §22 acceptance criterion maps to a test ID in `docs/architecture/acceptance-tests.md` (created in Phase 1).

---

## 17. Environments and deployment

| Env | Web | Database | Notes |
| --- | --- | --- | --- |
| Local | `npm run dev` (`.claude/launch.json` "web") | `supabase start` + `seed.sql` | |
| Preview | Vercel preview per pull request | Supabase staging project (or a Supabase branch per PR) | Seeded test data only |
| Production | Vercel production on the MSM menu domain | Supabase production (paid plan, daily backups) | Migrations via CI only |

Env vars (names in `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_MENU_BASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`, `SENTRY_AUTH_TOKEN`.

---

## 18. Build order (maps to spec §21)

| Phase | Work packages (in order) | Done when |
| --- | --- | --- |
| **1 Foundation** | Next.js + TS + Tailwind + lint/format + `max-lines`; Supabase local + CI; base migration: enums, branches (+translations, slug history), profiles, roles/permissions/user tables, helpers in `private`, audit trigger framework, settings; RLS tests; auth (login, MFA, invites, guards); admin shell (sidebar, dashboard placeholders, forbidden/404); seed 7 branches (placeholder names); Sentry; acceptance-test map | Super Admin logs in with MFA; Branch Manager sees only their branches; CI green |
| **2 Menu management** | Media library + upload pipeline; categories (CRUD, translations, reorder); products (CRUD, translations, media, labels, allergens, draft/publish/archive); branch assignment; branch pricing table + `api.*` price functions; availability screen; `api.public_branch_menu` v1 + pgTAP | Spec §22 "Products and categories" + "Pricing and availability" pass |
| **3 Promotions** | Offers (types, translations, scope, schedule, products/categories); banners (scope, schedule, order); schedule boundary function; admin previews | Spec §22 "Offers and banners" pass |
| **4 Customer QR menu** | Public menu route, i18n + RTL, caching + revalidation, header, banner carousel, offers row, sticky category bar + scroll-spy, product cards and detail sheet, video handling, branch info, Google review button, unavailable page, privacy page, motion | Spec §22 "Customer menu" pass on iOS Safari and Android Chrome, Lighthouse ≥ 90 |
| **5 QR, analytics, controls** | QR generation + downloads; events endpoint + rollups + analytics screens + CSV; audit log viewer; dashboard cards with real data; permission review; security and performance testing; uptime checks | Spec §22 "Reliability" pass; security review clean |
| **6 Launch** | Real menu data entry (EN/AR) and price verification per branch; test every QR and review link; training; branch-by-branch rollout; feedback loop | All 7 branches live |

---

## 19. Open items for MSM (blocking only where marked)

| Item | Needed by | Default until confirmed |
| --- | --- | --- |
| Menu domain | Phase 4 (blocking for QR printing) | Vercel preview URL |
| Official branch names, slugs, addresses, phones, Maps and review links | Phase 1 seed (placeholders OK), Phase 6 (blocking) | Placeholders |
| Brand guidelines (logo, colours, fonts) | Phase 4 | Provisional tokens in `maison-ui-design` |
| Show sold-out items? Show price decimals? Arabic numerals? | Phase 4 | Show dimmed; no decimals when `.00`; Western digits |
| Branch Manager permissions (prices, offers, banners, contact) | Phase 1 seed | As in §9 |
| Allergen and dietary label lists | Phase 2 | 14 common allergens; Vegetarian, Vegan, Gluten-free, Contains nuts, Spicy |
| Video size limit and banner dimensions | Phase 2–3 | 30 MB MP4; banners 16:9 |
| Anonymous session id for analytics | Phase 5 | Not collected |
| Should branch menus be search-indexed? | Phase 4 | `index` with `Restaurant` schema |
| Ordering / POS / Arabic admin UI | Later phases | Out of scope |

---

## 20. Risks

| Risk | Mitigation |
| --- | --- |
| Stale menu after a change (wrong price shown) | Tag revalidation after commit, schedule-boundary TTL, alert on revalidation failure, e2e test for sold-out propagation |
| Branch Manager edits another branch | Branch checks in RLS **and** server code; pgTAP + route tests with two branches |
| Printed QR breaks after a slug or domain change | Permanent URLs, slug history redirects, uptime checks per branch, QR decode tests; domain fixed before printing |
| Weak Wi-Fi in malls/hospitals | Cached server-rendered menu, small JS, lazy media with posters, WebP variants |
| Poor Arabic quality | Human-entered Arabic only, review flag, RTL tests |
| Large videos slow the menu | Size limits, posters, lazy load, no autoplay with sound |

---

## 21. Decision log (changes made during the build, 13 Dec 2026)

| Change | From | To | Why |
| --- | --- | --- | --- |
| RPC schema | `api.*` functions | `public.*` functions (`public_branch_menu`, `public_branches`, `branch_current_slug`, `log_menu_events`, `admin_*`) | No extra "exposed schemas" setting needed in Supabase; anon still has no table grants (D11 unchanged) |
| Admin data | RTK Query | Server Components for reads + Server Actions for writes (`useAction`, `useOptimistic`) | Built into Next 16, less code, no client cache to keep in sync; `updateTag` refreshes the page after each save |
| i18n | `next-intl` | Typed in-house dictionaries (`src/i18n`) + one root layout per locale (`(menu)` EN, `(menu-ar)/ar` AR) | next-intl's header/cookie locale lookup fights Cache Components; per-locale root layouts give correct `<html lang dir>` on first paint |
| Caching | `unstable_cache` | Cache Components: `'use cache'` + `cacheTag(menu:all, menu:slug:x, menu:branch:id)` + `cacheLife` (revalidate = seconds to the next schedule boundary, ≤ 300s); admin actions call `updateTag` | Next 16 model (`cacheComponents: true`) |
| Proxy | `middleware.ts` | `src/proxy.ts`, matcher `/admin/:path*` only | Next 16 rename; public menus stay cookie-free and cacheable |
| CSP | nonce-based | static CSP with `script-src 'self' 'unsafe-inline'`, everything else locked (`frame-ancestors 'none'`, `object-src 'none'`, img/media/connect allow-lists) | Cached/prerendered pages can't carry per-request nonces |
| Branch categories | `branch_categories` table | Deferred | Not needed for v1; category visibility per branch follows its products |
| Analytics rollups | nightly `analytics_daily` | Aggregated on demand in `admin_analytics()` | 7 branches is small; add rollups when volume needs it |
| Global 404 | — | `src/app/global-not-found.tsx` (`experimental.globalNotFound`) | Several root layouts, so no shared not-found |
| Demo data | — | CC0 Wikimedia photos (1280px thumbnails, unoptimised) + `MENU_FIXTURES=1` dev switch reading `test/fixtures/menu-fixture.json` (generated from `seed.sql`) | Lets the menu run before the database is set up; never active in production |
| One role per user | many | `user_roles.user_id` is the primary key | Spec §17 `users.role_id`; simpler permission checks |
| File limit | 450 lines | 300 lines per file | Project owner's rule |
| Two-step sign-in | TOTP MFA required for Super Admin | Email + password only (`private.mfa_ok()` returns true; `/admin/mfa` removed) | Project owner’s decision; use strong unique passwords |
