// UserPromptSubmit hook: reminds Claude to load the project's mandatory skills.
// Output on stdout is added to Claude's context for this prompt.
const reminder = [
  'Project rules reminder (MSM QR digital menu, see CLAUDE.md "Skill routing"; spec in docs/spec/msm-qr-menu-prd.md):',
  '- Any code: invoke `maison-code-standards` first and follow docs/architecture/architecture-plan.md (plan before code).',
  '- Any UI/page/component/styling/animation: invoke `maison-ui-design` (it loads apple-design, emil-design-eng, frontend-design and the mandatory `maison-motion`). Check English and Arabic (RTL).',
  '- Prices, availability, offers, banners, branches, QR or what the public menu shows: `maison-menu-engine`.',
  '- Any database/auth/storage work: invoke `maison-supabase-security` with `supabase` and `supabase-postgres-best-practices`.',
  '- Tests: `maison-testing`. API routes, server actions, forms, uploads: `maison-app-security`. Menu copy: `maison-content`.',
  'Skip skills that do not apply to this request (for example pure questions or docs).',
].join('\n');

process.stdout.write(reminder + '\n');
