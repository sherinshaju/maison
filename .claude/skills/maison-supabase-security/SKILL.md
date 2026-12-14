---
name: maison-supabase-security
description: MANDATORY for any Supabase work on the MSM QR digital menu (Maison) — tables, migrations, RLS policies, roles and permissions (Super Admin, Menu Manager, Branch Manager, Staff), branch-scoped access, helper functions, the public menu function, storage buckets for product media, auth (email login, MFA, invites, rate limits), API keys, Data API exposure, audit triggers, RLS tests, advisors, backups and the pre-launch security checklist. Use together with the `supabase` and `supabase-postgres-best-practices` skills.
---

# Supabase security for the MSM menu

Load `supabase` (security checklist, CLI, docs) and `supabase-postgres-best-practices` (RLS basics, RLS performance, privileges) first. This skill adds the project's role model and rules. Supabase changes often: check the current docs (append `.md` to any docs URL) before relying on a dashboard path or API name. Business rules (effective price, visibility, scheduling) live in `maison-menu-engine`.

## 1. Role model (spec §2)

| Role | Scope | Can do |
| --- | --- | --- |
| `anon` (guest) | — | Nothing directly on tables. Reads the public menu only through `api.public_branch_menu` (and scan events through a server route) |
| Super Admin | All branches | Everything: branches, users and permissions, settings, QR, audit log |
| Menu Manager (marketing / central) | All branches | Products, categories, media, translations, global and branch offers/banners, scheduling, analytics |
| Branch Manager | Assigned branches (`user_branches`) | View branch menu; mark sold out; branch prices, branch offers/banners, branch contact and review link **if the permission is granted**; branch analytics |
| Staff (optional) | Assigned branches | Sold out / available only, unless granted more |
| Server (route handlers, cron) | — | Secret key, server-only: user invites, role changes, QR generation, scan-event inserts |

Permissions are configurable by the Super Admin (spec §2.2), so authorization checks **permissions**, not role names:

- `roles (id, name)`, `permissions (key)`, `role_permissions (role_id, permission_key)`, `user_roles (user_id, role_id)`, `user_branches (user_id, branch_id)`; optional `user_permission_overrides` if per-user grants are needed.
- Permission keys, e.g.: `products.manage`, `categories.manage`, `media.manage`, `pricing.edit_default`, `pricing.edit_branch`, `availability.edit`, `offers.manage_global`, `offers.manage_branch`, `banners.manage_global`, `banners.manage_branch`, `branches.manage`, `branches.edit_contact`, `qr.manage`, `analytics.view_all`, `analytics.view_branch`, `users.manage`, `audit.view`, `settings.manage`.
- **Never authorize from `user_metadata`** (users can edit it). Roles and branch assignments live in tables written only by Super Admin actions through server routes.

## 2. Helper functions (private schema, never exposed)

```sql
create schema if not exists private;

create or replace function private.has_permission(perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = (select auth.uid()) and rp.permission_key = perm
  )
$$;

create or replace function private.is_global_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur join public.roles r on r.id = ur.role_id
    where ur.user_id = (select auth.uid()) and r.scope = 'global'   -- Super Admin, Menu Manager
  )
$$;

create or replace function private.branch_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select ub.branch_id from public.user_branches ub where ub.user_id = (select auth.uid())
$$;

create or replace function private.can_access_branch(b uuid)
returns boolean language sql stable set search_path = '' as $$
  select private.is_global_user() or b in (select private.branch_ids())
$$;

revoke all on function private.has_permission(text), private.is_global_user(),
  private.branch_ids(), private.can_access_branch(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.has_permission(text), private.is_global_user(),
  private.branch_ids(), private.can_access_branch(uuid) to authenticated;
```

- `security definer` only when needed (reading role tables without recursive RLS), always with `set search_path = ''` and schema-qualified names, in `private`, with `execute` revoked from `public`.
- Never add `security definer` just to "fix" a permission error.
- If you require MFA, add `and ((select auth.jwt()) ->> 'aal') = 'aal2'` inside `has_permission` (see §5).

## 3. Table rules

**Every table in `public`:** enable RLS in the same migration that creates it, revoke default grants, grant only what's needed, then add policies. RLS on with no policy is deny-all, the right default.

```sql
alter table public.branch_products enable row level security;
revoke all on table public.branch_products from anon, authenticated;
grant select, update on table public.branch_products to authenticated;
```

### Policy templates

```sql
-- Global users read all catalogue rows
create policy "staff read products" on public.products for select to authenticated
using ( (select private.is_global_user()) or (select private.has_permission('products.manage')) );

-- Branch-scoped read
create policy "read own branch products" on public.branch_products for select to authenticated
using ( (select private.can_access_branch(branch_id)) );

-- Sold-out toggle: own branches + permission; WITH CHECK keeps branch_id fixed
create policy "update availability" on public.branch_products for update to authenticated
using ( (select private.can_access_branch(branch_id)) and (select private.has_permission('availability.edit')) )
with check ( (select private.can_access_branch(branch_id)) );
```

Column-level limits (a Staff user may change `is_available` but not `custom_price`) are **not** expressible in RLS alone. Do one of:
- revoke `update` on the table and expose narrow functions (`api.set_availability`, `api.set_branch_price`) that check the specific permission inside; or
- `grant update (is_available) on public.branch_products to authenticated` plus a trigger that rejects price changes without `pricing.edit_branch`.

Prefer the narrow functions: one place for the check, the audit write and the validation.

Policy rules:
- Always `to authenticated` / `to anon`; never `auth.role()`; never `or auth.uid() is null`.
- `TO authenticated` alone is not authorization: always add a permission or branch predicate.
- UPDATE needs a SELECT policy too, plus `WITH CHECK`.
- Wrap `auth.uid()`, `auth.jwt()` and helper calls in `(select …)` so they're evaluated once per statement.
- Index every column used in policies and joins (`branch_id`, `product_id`, `user_id`, `status`, `start_at`, `end_at`).

### Access matrix (r = read, w = write; writes preferably through `api.*` functions or server routes)

| Table | anon | Super Admin | Menu Manager | Branch Manager | Staff |
| --- | --- | --- | --- | --- | --- |
| `branches` | via public function | r/w | r | r own; w contact/review link with `branches.edit_contact` | r own |
| `products`, `product_translations`, `product_media`, `categories`, `category_translations` | via public function | r/w | r/w | r | r |
| `branch_products` | via public function | r/w | r/w | r own; `is_available`; `custom_price` with `pricing.edit_branch` | r own; `is_available` with `availability.edit` |
| `branch_categories` | via public function | r/w | r/w | r own | r own |
| `offers`, `offer_translations`, `offer_branches`, `offer_products` | via public function | r/w | r/w | r own; w `scope = 'branch'` for own branches with `offers.manage_branch` | — |
| `banners`, `banner_branches` | via public function | r/w | r/w | r own; w branch banners with `banners.manage_branch` | — |
| `media` | public URLs of used media | r/w | r/w | r; upload with `banners.manage_branch` | — |
| `qr_codes` | — | r/w | r | r own | — |
| `menu_scan_events` | insert via server route only | r | r | r own branches | — |
| `users` / profiles, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_branches` | — | r/w (server route for auth changes) | r own | r own | r own |
| `audit_logs` | — | r | r (if `audit.view`) | — | — |
| `settings` | — | r/w | r | r | — |

Keep tables the client never needs (`audit_logs` writes, scan-event raw data, slug history) in a non-exposed schema (e.g. `internal`) where practical.

### The public menu function

- `api.public_branch_menu(branch_slug text, locale text)` is the **only** anon entry point for menu data. It lives in a schema exposed to the Data API only if the app calls it client-side; prefer calling it from Server Components.
- `security definer`, `set search_path = ''`, `stable`; returns only published, active, in-schedule, assigned, visible rows and only public columns (no `created_by`, internal SKU notes, audit data).
- `grant execute … to anon, authenticated`; nothing else is granted to `anon`.

### Views and functions
- Views: `create view … with (security_invoker = true)`; never expose a view that bypasses RLS.
- `api.*` mutation functions check permission and branch access inside, run in one transaction, and default to `security invoker` unless they must read role tables.
- Revoke `execute` from `public` on every new function; grant to specific roles.

## 4. Storage

| Bucket | Public? | Write | Read |
| --- | --- | --- | --- |
| `media` (product images/videos, category images, offer/banner media) | Public read | Menu Manager / Super Admin (`media.manage`); Branch Managers into `branches/<branch_id>/…` with `banners.manage_branch` | Anyone via public URL (only referenced media appears on menus) |
| `qr` (generated QR PNG/SVG/PDF) | Private | Server only | Admins via short-lived signed URLs |
| `exports` (CSV reports) | Private | Server only | Requesting admin via signed URL (≤ 10 min) |

```sql
create policy "branch manager uploads branch media" on storage.objects for insert to authenticated
with check (
  bucket_id = 'media'
  and (storage.foldername(name))[1] = 'branches'
  and (storage.foldername(name))[2]::uuid in (select private.branch_ids())
  and (select private.has_permission('banners.manage_branch'))
);
```

- No policy = no uploads. `upsert` needs INSERT + SELECT + UPDATE.
- Bucket limits: images JPEG/PNG/WebP ≤ 5 MB; videos MP4 (H.264) ≤ the size agreed with MSM (check the plan's per-file limit). Verify the real MIME type on the server.
- Strip EXIF from images; generate responsive variants (or use image transformations / `next/image`).
- Deleting media in use (product, banner, offer) is blocked or requires choosing a replacement (spec §13).

## 5. Auth settings

- **Admin-only auth.** Guests never sign in. No public sign-up: disable sign-ups; Admins with `users.manage` add people through `public.admin_create_user` (migration 0010: security definer, permission and branch checks inside, one transaction, writes `auth.users`/`auth.identities`, role and branches; only a Super Admin can create a Super Admin), or by email invite through a server route when the secret key is configured. New accounts must change their password on first sign-in. Re-test sign-in for new accounts after any Supabase Auth upgrade.
- Email + password (or magic link) with strong password rules and leaked-password protection if available on the plan.
- **Email + password only** (project owner’s decision, 13 Dec 2026): no two-step sign-in; `private.mfa_ok()` always returns true (migration 0008). Use strong, unique passwords and leaked-password protection.
- Review Authentication › Rate Limits; add CAPTCHA (Turnstile) on the login and password-reset forms if abuse appears.
- Short access-token expiry (about 1 hour) with refresh-token rotation. On user removal or role change: update tables, sign out the user's sessions; remember existing access tokens stay valid until they expire, so critical checks read the tables, not just JWT claims.
- Server code verifies the user with `getUser()` / `getClaims()`; never trust `getSession()` on the server.
- Custom SMTP for invite and reset emails (MSM-branded sender), with link tracking off.

## 6. Keys, secrets and API exposure

- Browser: **publishable key only.** The secret key lives only in server env vars; never in any `NEXT_PUBLIC_*` variable.
- Scoped personal access tokens for the CLI and MCP, limited to this project.
- Data API: expose only the schemas the app needs; keep `private` and `internal` unexposed. New tables need explicit grants plus RLS.
- SSL enforcement and network restrictions for direct database connections. Don't share database passwords.
- Pin `@supabase/supabase-js` and `@supabase/ssr` versions and commit the lockfile.

## 7. Audit and privacy

- `audit_logs` via triggers on `products`, `branch_products`, `categories`, `offers`, `banners`, `branches`, `user_roles`, `user_branches`, `role_permissions`, `settings`: actor (`auth.uid()`), action, entity type/id, old and new values, timestamp. Audit rows are insert-only (no update/delete grants, even for Super Admin).
- Every price change (base and custom) must produce an audit row (spec §7.2 rule 9).
- `menu_scan_events` holds no personal data: branch, event type, product id, coarse device type, timestamp; an anonymous session id only if MSM approves it after a privacy review (UAE PDPL).
- Backups: paid plan with daily backups before launch; decide on Point-in-Time Recovery; test a restore on a branch (spec §20, §22).
- Migrations through the GitHub integration or CI, tested on a staging branch first.

## 8. Testing and review (every migration)

1. **pgTAP RLS tests** (`supabase test db`) for each table and `api.*` function: anon, Super Admin, Menu Manager, Branch Manager of branch A, Branch Manager of branch B, Staff of branch A, a user with no role. Prove denied reads return no rows and denied writes affect zero rows; Staff can't change prices; Branch Manager A can't touch branch B.
2. Test `api.public_branch_menu` returns nothing for draft/archived products, unassigned products, inactive branches, expired or future offers/banners.
3. Run **security and performance advisors** (`supabase db advisors` or MCP `get_advisors`) and fix every security finding before merging.
4. Check: RLS on, default grants revoked, policies have `to` roles, permission/branch predicates, `with check` on updates, indexes on policy columns, views `security_invoker`, functions with `search_path = ''`.
5. For any data bug ("rows visible to the wrong user", "permission denied"), fetch Supabase's debugging docs before changing policies.

## 9. Pre-launch security checklist

- [ ] RLS on every exposed table; advisors show no security warnings
- [ ] RLS tests pass for every role, with two branches isolated
- [ ] `anon` has no table grants; only `api.public_branch_menu` is executable by anon
- [ ] No secret key in client bundles (`grep` the build output for the key prefix)
- [ ] Public sign-up disabled; invites only; strong passwords
- [ ] Media uploads validated (type, size), QR/exports buckets private
- [ ] Audit triggers on all sensitive tables; price changes audited
- [ ] SSL enforcement and network restrictions on; scoped tokens for CLI/MCP
- [ ] Daily backups on; restore tested
