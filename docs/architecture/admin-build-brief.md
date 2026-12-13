# Admin build brief (for everyone building admin screens)

Project: MSM QR digital menu (`D:\maison`). Next.js 16.5 (App Router, **Cache Components on**, `src/proxy.ts` instead of middleware), React 19, TypeScript strict, Tailwind v4 tokens, Supabase (RLS), Vercel.

## Read first
- `CLAUDE.md`, `docs/architecture/architecture-plan.md`, `docs/user-stories/README.md`, `docs/spec/msm-qr-menu-prd.md` (sections for your screens)
- Skills: `.claude/skills/maison-code-standards/SKILL.md`, `maison-ui-design/SKILL.md` (Step 5 admin), `maison-menu-engine/SKILL.md`, `maison-app-security/SKILL.md`, `maison-content/SKILL.md`
- Schema + RLS + functions: `supabase/migrations/*.sql`, demo data: `supabase/seed.sql`
- Next 16 docs are bundled: `node_modules/next/dist/docs/` (read before using an API you're unsure of)

## Copy these reference implementations
- Data loader: `src/features/branch-menu/api/getBranchProducts.ts` (RLS-scoped select, cast embedded rows through `unknown`)
- Server actions: `src/features/branch-menu/actions.ts`, `src/features/media/actions.ts`
- Client screen: `src/features/branch-menu/components/AvailabilityBoard.tsx` (optimistic), `src/features/media/components/MediaLibrary.tsx` (dialog + form)
- Page: `src/app/(admin)/admin/(dashboard)/availability/page.tsx` and `.../media/page.tsx`

## Shared building blocks (use, don't edit — report needed changes instead)
- `src/components/admin/`: `Field` (Field, Input, Textarea, Select, Checkbox), `Switch`, `Dialog` (Dialog, ConfirmDialog), `Display` (StatusChip, scheduleStatus, PageHeader, Panel, EmptyState, StatCard, Table, Skeleton), `useAction`, `TranslationFields`, `BranchPicker`, `BranchSwitcher`
- `src/components/ui/`: `Button`/`buttonClass`, `Sheet`, `icons` (`iconFor`, `iconKeys`), `cn`
- `src/features/media/components/MediaPicker.tsx`: `MediaField` (single), `MediaPickerDialog` (multiple); `MediaThumb`
- `src/features/admin-shell/components/Forbidden.tsx`
- Branch override actions to reuse: `setAvailability`, `setBranchPrice`, `setAssignment` in `src/features/branch-menu/actions.ts`
- Libs: `@/lib/actions` (runAction, validate, check), `@/lib/auth/guard` (requirePermission, requireStaff, assertBranchAccess), `@/lib/auth/session` (getAdminUser, can), `@/lib/cache/revalidate` (revalidateMenus, refreshAdmin), `@/lib/validation` (aedPrice, slug, httpsUrl, googleUrl, optionalText, emptyToNull, slugify), `@/lib/format/money` (formatAED, toFils), `@/lib/format/date` (formatDate, formatDateTime, toDubaiInput, fromDubaiInput, relativeFromNow), `@/lib/errors` (AppError), `@/lib/media` (mediaUrl)

## Rules
1. **Pages**: server `page.tsx` renders `<PageHeader>` + `<Suspense fallback={<Skeleton…/>}>` around an async `Content` that calls `getAdminUser()`, checks the permission (render `<Forbidden what="…" />`), loads data, renders a client component. Every request-time read (cookies via `createClient`, `params`, `searchParams` — both are Promises) must be inside Suspense.
2. **Mutations**: `'use server'` files at `src/features/<feature>/actions.ts`. Each action: `runAction(async () => { const user = await requirePermission(…); const data = await validate(schema, input); assertBranchAccess(…) when branch-scoped; write with `createClient()` (RLS applies); `revalidateMenus({ branchIds })` or `{ all: true }` when public menus change, else `refreshAdmin()`; return small data }, 'Saved.')`. Audit rows come from DB triggers — don't write them.
3. **Forms**: react-hook-form + `yupResolver`, schema in `src/features/<feature>/schemas.ts` shared with the action. Translation keys are `<field>_en` / `<field>_ar`; English required, Arabic optional. Use `useAction(action, { setError, onSuccess })`. Never clear input on error.
4. **Money** as strings validated by `aedPrice`, sent to numeric columns as strings, shown with `formatAED`. **Dates**: `<input type="datetime-local">` in Dubai time via `toDubaiInput`/`fromDubaiInput`.
5. **UI**: ≤ 300 lines per file (a hook blocks longer files) — split components. Tokens only (`bg-surface`, `bg-bg`, `bg-surface-muted`, `text-muted`, `border-line`, `text-brand`, `bg-brand`, `text-gold`, `bg-gold-soft`, `text-danger`, `bg-success-bg`…), radii via the `--radius-card`, `--radius-tile` and `--radius-control` variables (e.g. `rounded-[var(--radius-card)]`), no raw colours. Plain sentence-case copy for non-technical staff; no ALL CAPS labels, no "→" in buttons, destructive confirms say exactly what happens. Every list: search; loading, empty, error, success states. Mobile-first: works at 375px (tables inside `<Table>` scroll; prefer card lists on phones), 768px, 1440px. Touch targets ≥ 44px. Pressables get `press`.
6. **Security**: never trust ids/scope/prices from the client; re-check permission + branch on the server. Validate URLs (`httpsUrl`, `googleUrl`). No secrets in client code.
7. **Don't**: edit SQL migrations, shared components, other features' files, `package.json`; run or stop dev servers; run `npm install` (report if a package is truly needed). If the database needs a change, describe it in your report.
8. **Verify** (the database isn't reachable from here and you can't sign in): `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` must pass. Add Vitest tests for pure logic and schemas next to the file (`*.test.ts`).
9. Final report: files created, what each screen does, anything not done, any shared-component or DB change you need.
