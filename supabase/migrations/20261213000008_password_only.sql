-- MSM QR Menu — 0008: admins sign in with email + password only (project owner's decision,
-- 13 Dec 2026). Super Admins no longer need two-step sign-in (aal2) for permissions to apply.
create or replace function private.mfa_ok()
returns boolean language sql stable set search_path = '' as $$
  select true
$$;
