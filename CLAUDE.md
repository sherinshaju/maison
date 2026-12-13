# Maison — MSM QR Digital Menu

Centralised digital menu platform for **Maison Samira Maatouk (MSM)**: 7 café/restaurant branches in the UAE (expandable). One admin dashboard manages a central catalogue; each branch has its own permanent QR menu URL with branch-specific prices, availability, offers and banners.

**Core principle:** one central management platform, seven independent branch menus, one consistent MSM brand experience.

## Sources of truth

- Spec / PRD: `docs/spec/msm-qr-menu-prd.md` (cite section numbers).
- Architecture plan: `docs/architecture/architecture-plan.md` — decisions (§1), data model (§6), routes (§5), permissions (§9) and build order (§18). Update it first, in the same change, when something doesn't fit.

## Scope (initial release)

In: admin dashboard, products and categories, branch management, branch price overrides, availability (sold out), global and branch offers and banners with scheduling, media library (images + video), customer QR menus (mobile-first, English + Arabic RTL), Google review links, roles and permissions, basic scan analytics, audit history.

Out (later phases): online ordering, payments, POS, delivery aggregators, loyalty, customer accounts, native apps.

## Stack (recommended in spec §19, confirm in the architecture plan)

Next.js (App Router) + TypeScript, Supabase (Postgres, Auth, Storage), Vercel, server-side QR generation, first-party analytics. Currency AED (`numeric(10,2)`), time zone Asia/Dubai (store UTC).

## Skill routing

| Work | Skill(s) |
| --- | --- |
| Any code | `maison-code-standards` first (plan before code) |
| Any UI, page, component, styling, animation | `maison-ui-design` (loads `apple-design`, `emil-design-eng`, `frontend-design`, `maison-motion`) |
| Prices, availability, visibility, offers, banners, branches, QR, public menu query | `maison-menu-engine` |
| Database, RLS, auth, storage, migrations | `maison-supabase-security` + `supabase` + `supabase-postgres-best-practices` |
| API routes, server actions, forms, uploads, proxy (middleware), release review | `maison-app-security` |
| Tests, CI, bug fixes | `maison-testing` |
| Error monitoring, alerts, uptime | `maison-observability` |
| Menu copy, offers text, EN/AR strings | `maison-content` |
| Scan analytics and reports | `analytics-tracking` |
| New feature definition, UX audits | `ux-research-stories` |
| Deployment | `deploy-to-vercel` |

## Open decisions (spec §23) — don't assume, ask

Customer ordering (menu-only for now), languages (EN + AR), branch access model, POS integration, decimal display of prices, Arabic numeral style, whether sold-out items are shown, whether branch menus are search-indexed, MSM brand guidelines (colours, fonts, logo), menu domain.

## Development phases (spec §21)

1 Foundation · 2 Menu management · 3 Promotions · 4 Customer QR menu · 5 QR, analytics and controls · 6 Launch and improvement.

## Run it

```powershell
npm install
npm run dev          # http://localhost:3000  (menu: /bas-mall, /ar/bas-mall · admin: /admin)
npm test             # Vitest
npm run typecheck    # tsc
npm run db:bundle    # rebuild supabase/setup.sql from migrations + seed
```

- Database: run `supabase/setup.sql` once in the Supabase SQL Editor, create your user in Authentication › Users, then `select private.grant_super_admin('you@example.com');`.
- `MENU_FIXTURES=1` in `.env.local` serves the demo menu from `test/fixtures/menu-fixture.json` (development only) — remove it once the database is set up.
- Admin screens follow `docs/architecture/admin-build-brief.md`.
