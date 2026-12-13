---
name: maison-observability
description: Error monitoring and observability for the MSM QR digital menu (Maison) with Sentry (Next.js SDK) — setup for client, server and edge, linking AppError reference IDs to Sentry events, scrubbing personal data, source maps, performance tracing, alerts for public menu failures, publish/revalidation failures and permission errors, release tracking, plus uptime checks per branch URL and logging rules. Use when setting up monitoring, handling errors in code, investigating a reported reference ID, or configuring alerts.
---

# Observability (Sentry + logs + uptime)

Check the current Sentry Next.js docs before setup (the SDK and its config files change between versions). Spec §20 requires error logging and monitoring.

## 1. Setup

- Install the Sentry Next.js SDK with its wizard; config for client, server and edge runtimes; `global-error.tsx` and `error.tsx` report to Sentry.
- `SENTRY_DSN` per environment (preview and production as separate environments); `SENTRY_AUTH_TOKEN` only in CI/Vercel for source-map upload.
- Upload source maps at build time, but **don't serve them publicly**.
- Set `release` to the git commit SHA so errors map to deployments.
- Add `connect-src` for the Sentry ingest host in the CSP (see `maison-app-security`).
- Tag every event with `app: menu | admin` and, where known, `branch` (slug, not user data).

## 2. Link errors to users (the reference ID)

- `toAppError()` assigns a short `referenceId` (for example `MSM-7F3K2`) and reports unexpected errors with `Sentry.captureException(err, { tags: { referenceId, code, area } })`.
- Admin UI shows: "Something went wrong. Reference: MSM-7F3K2." so staff can report it.
- Expected errors (validation, forbidden, not found, rate limited) are **not** sent as exceptions; count them as breadcrumbs or metrics only.

## 3. Privacy

- `sendDefaultPii: false`. A `beforeSend` hook removes emails, names, tokens and session IDs from messages, URLs, request bodies and breadcrumbs.
- Identify admin users only by internal UUID (`Sentry.setUser({ id })`). Guests are never identified.
- Session replay: off on the public menu; if used in admin, mask all text and inputs.

## 4. What to trace and alert on

| Signal | Alert |
| --- | --- |
| Any 5xx or render error on a public branch menu page | Immediate (email/Slack to the on-call person) |
| `api.public_branch_menu` errors or slow (> 1s p95) | Immediate |
| Publish/mutation succeeded but cache revalidation failed (stale menu risk) | Immediate |
| Spike in `FORBIDDEN` or failed logins | Within an hour (possible misuse) |
| Media upload or QR generation failures | Within an hour |
| New error type in production | Daily digest |
| Public menu LCP regressions (Web Vitals) | Weekly review |

Performance tracing: sample about 10–20% of transactions in production; the public menu should mostly be cache hits, so watch the miss path.

## 5. Logs and uptime

- Structured server logs (JSON): `level`, `referenceId`, `route`, `userId` (UUID, admin only), `branch`, `durationMs`; no personal data.
- Vercel runtime logs for request debugging; Supabase logs for database, auth and storage issues (check them before changing policies).
- Uptime checks every minute for each branch URL (all 7) and `/api/health`; alert after 2 failures. A broken branch URL means a broken printed QR code.
- `/api/health` checks database reachability and returns no sensitive details.

## 6. Using it day to day

1. Someone reports a reference ID or "the menu at Galleria shows the wrong price" → search Sentry by `referenceId` or `branch` tag, and check the audit log for recent changes to that product/branch.
2. Write a failing test reproducing it (`maison-testing`), fix, deploy, and mark the Sentry issue resolved in that release.
3. Review the weekly error digest and close or ticket each new issue.
