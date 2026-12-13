---
name: maison-app-security
description: Application-level security for the MSM QR digital menu (Maison), beyond the database — Next.js security headers and CSP, admin route protection, permission and branch checks in every route handler and server action, rate limiting on the public menu, scan tracking and login, input validation and output safety, media upload safety, safe external links (Google review/Maps URLs), secrets handling, dependency checks, logging without personal data, and the pre-release security review. Use when building any API route, server action, form, upload, auth flow, middleware, third-party script, or before any release.
---

# App security for the MSM menu

Database security lives in `maison-supabase-security`. This skill covers the web app (spec §19–20). Check current docs for exact config keys before implementing.

## 1. Security headers (set in `next.config` headers or `src/proxy.ts`)

| Header | Value / rule |
| --- | --- |
| `Content-Security-Policy` | Nonce-based CSP: `default-src 'self'`; scripts from self + nonce (+ Sentry, CAPTCHA provider if used); `img-src` self, Supabase Storage host, data:, blob:; `media-src` self + Supabase Storage; `connect-src` self, Supabase, Sentry; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`. Start in report-only mode, then enforce. |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Camera, microphone, geolocation, payment all off |
| `X-Frame-Options` | `DENY` (backup for `frame-ancestors`) |

Remove `X-Powered-By`. Admin pages also send `Cache-Control: no-store` and `X-Robots-Tag: noindex`.

## 2. Auth and authorization in the app

- `src/proxy.ts` (Next.js 16 name for middleware) protects `/admin/*` (signed-in user with at least one role; MFA `aal2` where required) and redirects, it doesn't just hide UI. Public menu routes never read admin sessions.
- **Every route handler and server action re-checks** the user (`getUser()`/`getClaims()` on the server), the specific **permission**, and **branch access** for the branch IDs it touches. Never trust IDs, roles, prices, branch IDs or `scope` sent by the browser: load the record and check its real branch.
- A Branch Manager request that names another branch returns `FORBIDDEN` with no detail about that branch.
- Cookies: `HttpOnly`, `Secure`, `SameSite=Lax`; no tokens in `localStorage`.
- Mutating routes accept only POST/PATCH/DELETE and check the `Origin` header (CSRF defence). Server Actions keep Next.js's built-in origin check on.

## 3. Rate limiting and bot protection

| Endpoint | Limit | Extra |
| --- | --- | --- |
| Admin login / password reset / MFA verify | 5 per account per 15 min, 20 per IP per hour; lock after repeated failures | CAPTCHA if abuse appears; generic error messages |
| Public branch menu pages | Served from cache/CDN; firewall rules for floods | No per-request DB hit when cached |
| Scan / view event endpoint | 60 per IP per minute; drop silently above the limit | Validate `branch_id`/`product_id` exist; no PII |
| Admin APIs | 300 per user per minute | Auth + permission |
| CSV export, QR PDF generation | 10 per user per hour | Auth + permission |

Use a shared store for limits (for example Upstash Redis or Vercel's firewall rate limits); in-memory counters don't work across serverless instances. Return `RATE_LIMITED` as an `AppError` with a friendly message (admin) or a silent no-op (scan events).

## 4. Input and output safety

- Every route handler and server action validates body, query and params with the yup schema first (`stripUnknown: true`), including prices (positive, ≤ 2 decimals, sane max), dates (`end_at > start_at`), slugs (`^[a-z0-9-]+$`) and locale (`en`|`ar`).
- Never build SQL strings; use supabase-js or parameterised database functions.
- React escapes output. Product descriptions, offer terms and banner text are plain text (rendered with line breaks), not HTML. If rich text is ever added, sanitise on the server with an allow-list.
- **External URLs** (Google review URL, Google Maps URL, banner click-through URL): validate as `https:`; review and Maps links must match an allow-list of Google hosts (`g.page`, `maps.app.goo.gl`, `www.google.com`, `maps.google.com`, `search.google.com`); render with `rel="noopener noreferrer"` and `target="_blank"`. No `javascript:` or `data:` URLs.
- Redirect targets after login (`?next=`) must be relative `/admin/...` paths (no open redirects).
- Don't reveal whether an email has an account in login/reset messages.

## 5. File uploads

- Upload straight to Supabase Storage under bucket policies (see `maison-supabase-security`), or through a signed upload URL issued by the server after a permission check.
- Allow-list MIME types (JPEG, PNG, WebP; MP4 H.264) and check the real file type on the server; enforce size limits.
- Re-encode images on the server (strips EXIF/GPS and hidden payloads); never serve uploads as HTML or SVG from our own domain (no SVG uploads unless sanitised).
- Show a preview before publishing (spec §4.2).

## 6. Secrets

- Secrets only in Vercel / Supabase environment settings, separate for preview and production; `.env*` files are git-ignored (keep a committed `.env.example` with names only).
- Only `NEXT_PUBLIC_*` variables reach the browser, and they hold public values only.
- Rotate a secret immediately if it ever appears in a commit, log or screenshot.
- Add a secret scan to CI (for example gitleaks) and a pre-commit hook.

## 7. Dependencies and supply chain

- Pin exact versions and commit the lockfile; install with `npm ci` in CI.
- Weekly dependency update pull requests (Dependabot or Renovate), reviewed, not auto-merged for major versions.
- `npm audit --audit-level=high` in CI; fix or document every high/critical finding.
- Check new packages before adding (downloads, maintainers, recent releases, install scripts). QR generation uses a well-maintained server-side library.

## 8. Logging and privacy

- Log errors with a reference ID (Sentry, see `maison-observability`), never emails, passwords, tokens or session IDs.
- Guests are anonymous: no cookies are needed for the public menu except a strictly necessary language preference. If any analytics identifier is added, it needs MSM approval and a privacy notice (UAE PDPL).
- Audit log for admin actions (see `maison-supabase-security`).

## 9. Before every release

1. Run the built-in `security-review` skill on the changes.
2. Check headers with a scanner (securityheaders.com or similar) on the preview deployment.
3. `npm audit` clean (high/critical), secret scan clean.
4. Try each admin API as a Branch Manager of another branch and as Staff: all denied.
5. Confirm the Supabase pre-launch checklist in `maison-supabase-security` still passes.
