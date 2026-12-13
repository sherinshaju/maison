---
name: maison-code-standards
description: MANDATORY before writing or changing ANY code in the MSM QR digital menu (Maison) — plan-first workflow, architecture and feature folders (admin app + public menu), ES modules + TypeScript strict, 450-line file limit, shared/compound components, react-hook-form + yup forms, Server Components + Server Actions for admin data and cached Server Components for the public menu, English/Arabic i18n with RTL, AppError error handling with user-facing messages, required pages, and skeleton loaders. Use for every feature, component, page, hook, API route, server action or refactor.
---

# Maison code standards

## Step 0 — Plan before code (every task)

1. Read `docs/architecture/architecture-plan.md` (the source of truth: decisions, data model, routes, permissions, build order) and the relevant sections of the spec `docs/spec/msm-qr-menu-prd.md`.
2. Write a short plan before editing: files to create or change (with their folder), shared components to reuse or extend, data access (Server Component loader + Server Action), yup schemas, permissions checked, cache tags revalidated, error cases and their user messages, skeletons, EN/AR strings. If something doesn't fit the architecture, update the plan file first and say so.
3. For UI work also run `maison-ui-design` (which brings `maison-motion`). For anything touching prices, availability, offers, banners or visibility, run `maison-menu-engine`. For database work run `maison-supabase-security`.

## Two apps, one codebase

| App | Routes | Users | Data |
| --- | --- | --- | --- |
| Public menu | `src/app/(menu)/[locale]/[branch]/…` (a `src/proxy.ts` rewrite serves `/<branch>` in the default locale so QR URLs stay short and permanent) | Anonymous guests | Server Components + cached `api.public_branch_menu` |
| Admin | `src/app/(admin)/admin/…` | Super Admin, Menu Manager, Branch Manager, Staff | Server Components (reads) + Server Actions (writes) |

They share `src/components/ui`, `src/lib` and types, but the public menu never imports admin features and ships no admin code to the browser.

## Hard rules

1. **ES modules + TypeScript strict.** `import`/`export` only, named exports, `@/` alias, no `require`, no `any` without a comment explaining why.
2. **300 lines max per file** (enforced by ESLint `max-lines` and the project hook). Aim for under 200. One component per file. Split into sub-components, hooks (`useX`) and utils long before the limit.
3. **Shared before new.** Search `src/components/ui`, `src/components/shared` and the feature's `index.ts` before creating anything. Cards use one **Card** compound system (`Card.Media`, `Card.Body`, `Card.Title`, `Card.Meta`, `Card.Price`, `Card.Badges`, `Card.Footer`) with thin variants (`ProductCard`, `OfferCard`, `BranchCard`, `StatCard`). Shared admin pieces: `DataTable`, `StatusChip`, `BranchSelector`, `PriceCell` (default/custom), `MediaPicker`, `TranslationFields` (EN + AR side by side), `ScheduleFields`, `ConfirmDialog`. Follow the `composition-patterns` skill: compound components and explicit variants instead of boolean props.
4. **Feature folders.** `src/features/<feature>/{components,api,schemas,hooks,utils,types.ts,index.ts}`. Features: `products`, `categories`, `branches`, `branch-pricing`, `offers`, `banners`, `media`, `qr-codes`, `reviews-links`, `analytics`, `users-roles`, `audit-log`, `settings`, `public-menu`. Routes in `src/app` stay thin. A feature imports another only through its `index.ts`.
5. **Data:**
   - Public menu: Server Components only, reading through the cached public menu function (see `maison-menu-engine`). No client data fetching for menu content.
   - Admin: Server Components load data (inside `<Suspense>`, Cache Components rule); Server Actions write (`runAction` + `requirePermission` + `validate`); clients call them through `useAction` or `useOptimistic` for instant toggles. Filters and table state live in the URL. No `useEffect` + `fetch` for data. Follow `docs/architecture/admin-build-brief.md`.
   - Every mutation runs on the server (route handler or server action) that checks the user's permission and branch access, validates with yup, writes in a transaction, writes audit, then revalidates the cache tags.
6. **Money:** prices are `numeric(10,2)` AED in the DB, integer fils in TS math, formatted only through `formatAED`. Never parse prices to floats for arithmetic.
7. **i18n (EN + AR):** customer-facing strings live in `src/i18n/dictionaries.ts` (typed EN + AR); admin chrome is English in v1 (content fields are EN + AR). Set `<html lang dir>` per locale. Use CSS **logical properties** (`margin-inline-start`, `ps-4`/`pe-4`, `start-0`) everywhere, never left/right. Icons that imply direction (arrows, chevrons) flip in RTL. Database content comes from `*_translations` with English fallback.
8. **Forms:** **react-hook-form + yup** (`yupResolver`, `mode: 'onTouched'`), schema in `schemas/*.schema.ts`, types from `yup.InferType`, shared field components, the same schema re-validated on the server, server errors mapped back with `setError`, double submit blocked, input never cleared on error. Arabic fields are separate inputs with `dir="rtl"`; never auto-translate.
9. **Errors:** every failure becomes an `AppError` (`lib/errors`) and shows the user a plain message at the right level: field → section `<ErrorState onRetry>` → toast → `error.tsx` → `global-error.tsx`; unknown or inactive branch slugs and missing records call `notFound()`. No empty `catch`. No raw stack traces, SQL or provider messages shown to users. API routes return `{ error: { code, message } }` with the right status. Permission failures return `FORBIDDEN` with a message that doesn't leak other branches' data.
10. **Loading:** every data component has a `Component.Skeleton` with identical dimensions; routes have `loading.tsx`; shimmer is a transform-based sweep that's off under reduced motion; skeleton → content cross-fades (see `maison-motion`); delay skeletons by 150ms.
11. **Every async UI has four states designed:** loading, empty, error, success (plus sold-out, scheduled/expired and archived where relevant).
12. **Required pages:** public — branch menu, custom 404 / "menu unavailable" page (inactive branch), `error.tsx`, `global-error.tsx`, privacy notice (linked in the menu footer); admin — login, forgot/reset password, MFA step, 403 "no access", `not-found`, plus every section in the admin navigation (spec §3.2). `robots.txt` disallows `/admin`.
13. **Security:** secrets server-only; RLS on every table; role and branch checks in `src/proxy.ts` and again in every route handler/server action; server-side yup validation on every write (see `maison-app-security`).
14. **Accessibility and performance:** labelled inputs, keyboard support, visible focus; no layout shift; images via `next/image` with sizes; videos lazy, muted, `playsInline`, with poster; client components only where interactivity needs them. Public menu LCP < 2.5s on a mid-range phone over 4G.

## Patterns to copy

**Admin mutation (server side)**
```ts
// src/features/branch-pricing/api/setBranchPrice.ts  (server-only)
import 'server-only';
import { requirePermission } from '@/lib/auth/permissions';
import { setBranchPriceSchema } from '../schemas/setBranchPrice.schema';
import { revalidateBranchMenu } from '@/features/public-menu';

export async function setBranchPrice(input: unknown) {
  const user = await requirePermission('pricing.edit_branch');
  const data = await setBranchPriceSchema.validate(input, { stripUnknown: true });
  await user.assertBranchAccess(data.branchId);
  await db.rpc('set_branch_price', data);          // transaction + audit trigger
  revalidateBranchMenu(data.branchId);
}
```

**Client call with feedback (admin)**
```ts
const save = useAction(saveProduct, { setError, onSuccess: () => router.push('/admin/products') });
<form onSubmit={handleSubmit((v) => save.run(v))}>…<Button type="submit" loading={save.pending}>Save</Button></form>
```

**Form with yup**
```ts
// src/features/products/schemas/product.schema.ts
import * as yup from 'yup';
import { aedPrice } from '@/lib/validation';

export const productSchema = yup.object({
  nameEn: yup.string().trim().min(2, 'Enter the English name').required('Enter the English name'),
  nameAr: yup.string().trim().required('Enter the Arabic name'),
  categoryId: yup.string().uuid().required('Choose a category'),
  basePrice: aedPrice.required('Enter the default price'),
  status: yup.mixed<'draft' | 'active' | 'archived'>().oneOf(['draft', 'active', 'archived']).required(),
});
export type ProductForm = yup.InferType<typeof productSchema>;
```

**Error → user**
```ts
} catch (err) {
  const appError = toAppError(err);   // never show err.message directly
  toast.error(appError.userMessage, { action: appError.retryable ? retry : undefined });
}
```

## Review checklist (before saying a task is done)

- [ ] Plan written first; architecture plan still accurate
- [ ] No file over 300 lines; shared components reused; no duplicate card/price/form code
- [ ] Public menu: cached Server Component (`'use cache'` + tags); admin: Server Components + Server Actions, menus refreshed with `revalidateMenus`
- [ ] Every write: permission + branch check, yup on the server, audit, cache revalidation
- [ ] Prices never handled as floats; `formatAED` used
- [ ] All strings in EN and AR; RTL checked; logical CSS properties only
- [ ] Loading skeleton (same size), empty, error and success states all present
- [ ] Every error path shows a user message; no raw errors; unknown branch → `notFound()`
- [ ] Lint, type-check and tests pass; UI and motion reviews pass; works at 375px in EN and AR
