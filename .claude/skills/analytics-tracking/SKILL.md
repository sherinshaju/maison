---
name: analytics-tracking
description: Privacy-conscious first-party analytics for the MSM QR digital menu (Maison) — QR scan and menu view events stored in menu_scan_events, event plan (scans, category and product views, offer/banner views, review-button clicks), the server ingestion route, aggregation for the admin analytics screens (by branch, by date, top categories/products, device type), date-range filtering and CSV export, and privacy rules (no personal data, UAE PDPL). Use when adding tracking to the menu, building analytics or reports, or deciding whether to add a third-party analytics tool.
---

# Analytics: first-party menu events

Spec §14: simple, useful and privacy-conscious. Our own database is the source of truth; no third-party tracker is needed for the initial release.

## Event plan

| `event_type` | When | Fields |
| --- | --- | --- |
| `menu_open` | Branch menu page loads | `branch_id`, `source` (`qr` if the URL has `?src=qr`, else `link`), `locale`, `device_type` |
| `category_view` | A category section scrolls into view (once per page load) | `branch_id`, `category_id` |
| `product_view` | Product detail opened | `branch_id`, `product_id` |
| `offer_view` / `banner_view` | Offer card or banner visible ≥ 1s (once per page load) | `branch_id`, `offer_id` / `banner_id` |
| `banner_click` | Banner with a click-through URL tapped | `branch_id`, `banner_id` |
| `review_click` | "Review us on Google" tapped | `branch_id` |
| `language_switch` | EN ↔ AR | `branch_id`, `locale` |

Map these to `menu_scan_events (id, branch_id, event_type, product_id, category_id, offer_id, banner_id, source, locale, device_type, created_at)` — extend the spec's table with nullable columns rather than a JSON blob, so reports can be indexed.

## Collection

- The client sends events with `navigator.sendBeacon` (fallback `fetch(..., { keepalive: true })`) to one route, `POST /api/events`, batched where possible. One `lib/analytics.ts` helper with typed event names; no scattered calls.
- The route validates with yup, checks the IDs belong to that branch, rate-limits per IP (see `maison-app-security`), derives `device_type` (mobile/tablet/desktop) from the user-agent on the server, and inserts with the secret key. `anon` never inserts directly.
- Tracking never blocks rendering or interaction; failures are dropped silently.

## Privacy rules

- No names, emails, phone numbers, IP addresses or full user-agent strings stored. Don't store IPs even for rate limiting beyond the limiter's short TTL.
- No cookies or persistent identifiers for analytics. An anonymous session id (`anonymous_session_id` in the spec) only if MSM approves it after a privacy review; if used, random per tab session, never linked to anything else.
- Respect `Do Not Track`/`Global Privacy Control` by skipping non-essential events if MSM wants that stance.
- Mention the analytics in the privacy notice linked from the menu footer (UAE PDPL).

## Reporting (admin Analytics section)

- Metrics: total scans (`menu_open` with `source = 'qr'`), scans by branch, scans by date, most viewed categories, most viewed products, offer/banner views and clicks, review clicks, device type split.
- Date-range filter (in Asia/Dubai), branch filter (Branch Managers are limited to their branches by RLS), CSV export through a server route.
- Aggregate with SQL views or materialized views refreshed by `pg_cron` (e.g. daily rollups in `analytics_daily`), so dashboards don't scan raw events. Keep raw events for an agreed retention period (e.g. 13 months), then delete or roll up.
- Dashboard "Total QR scans" card reads from the rollup.

## Optional extras (only with MSM's approval)

- Vercel Web Analytics / Speed Insights for performance (cookieless).
- If MSM later wants GA4 or similar, it needs a consent banner and an update to the privacy notice; it never replaces the first-party tables for branch reports.
