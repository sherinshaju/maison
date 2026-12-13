---
name: ux-research-stories
description: UX analysis and user-story writing for the MSM QR digital menu (Maison). Use before building a new feature, page or flow (customer menu, product management, branch pricing, offers and banners, availability, QR codes, analytics, users and roles) to define personas, journeys, user stories with acceptance criteria tied to the spec, and edge cases; also use to audit an existing flow's UX or analyse another restaurant's digital menu.
---

# UX research and user stories

Produce this before code for any new feature. Keep it short. It is a working spec, not an essay. The source of requirements is `docs/spec/msm-qr-menu-prd.md`; cite its section numbers.

## 1. Personas (reuse these, add new ones only with a reason)

| Persona | Context | Main goal | Main worry |
| --- | --- | --- | --- |
| Café guest | At the table or counter, phone in one hand, scans the QR; may prefer Arabic; mall/hospital Wi-Fi can be weak | See what's available and what it costs, fast | Slow loading, wrong prices, items that turn out unavailable |
| Hospital visitor (e.g. Reem Hospital branch) | Short visit, tired or in a hurry | Quick grab-and-go choice | Long menus, unclear allergens |
| Central menu / marketing manager | Desktop, manages content for all branches | Update products, photos and promotions once for every branch | Making mistakes that hit 7 menus at once; Arabic content quality |
| Branch manager | Phone or tablet during service, busy | Mark items sold out and adjust local prices/offers in seconds | Fiddly screens, changing the wrong branch |
| Staff | Phone, limited permissions | Toggle sold out / available | Accidentally changing something else |
| Super Admin | Desktop, owns the platform | Control branches, users, permissions and QR codes; trust the audit trail | Unauthorised changes, broken printed QR codes |

## 2. Journey map

For the feature, list stages. Guest: Scan → Load → Browse → Decide → (Order with staff) → Review. Admin: Plan → Create/Edit → Assign/Schedule → Preview → Publish → Verify on the menu. For each stage give: user action, touchpoint (QR, menu page, admin screen), emotion (+/–), pain point, and the opportunity we design for.

## 3. User stories

Format: **As a** <persona>, **I want** <capability>, **so that** <outcome>.

Each story gets:
- **Acceptance criteria** in Given / When / Then, covering the happy path plus at least 2 edge cases (e.g. sold out, missing Arabic translation, offer starts mid-session, branch inactive, no permission, upload too large, network drop on save).
- **Spec reference** and the matching acceptance criterion from spec §22.
- **Phase:** 1–6 per spec §21.
- **Data touched:** tables and fields (`products`, `branch_products`, `offers`…).
- **Roles and permissions:** which permission keys allow it; branch scope (see `maison-supabase-security`).
- **Audit:** which audit entries it writes.
- **Cache:** which branch menus must refresh (see `maison-menu-engine` §7).
- **Analytics events:** which events fire (see `analytics-tracking`).
- **EN/AR:** strings and content needed in both languages.

## 4. Competitor / reference analysis (when asked)

For each reference menu (other café chains' QR menus, menu platforms): what it does well, what it does badly, and what we adopt, improve or skip. Copy patterns, never branding, photos or copy text. Note load time and taps-to-product as numbers.

## 5. UX audit checklist (existing flow)

- Guest: menu visible within 2s on 4G; a product's price reachable in ≤ 2 taps; sold-out items obvious; offers' terms clear; Arabic layout correct.
- Branch manager: marking an item sold out takes ≤ 3 taps on a phone; the current branch is always visible.
- Central team: the effect of a change is clear before saving ("affects 7 branches"); preview before publish.
- Error, empty and loading states exist and are helpful.
- Accessibility: labels, focus, contrast, tap targets, screen-reader names in both languages.

Output a table: Issue · Severity (High/Med/Low) · Evidence · Fix.

Hand the result to `maison-ui-design` when moving to UI work.
