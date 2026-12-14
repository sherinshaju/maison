-- MSM QR Menu — 0009: people added with a temporary password must choose their own on first sign-in.

alter table public.profiles add column if not exists must_change_password boolean not null default false;

-- Lets a signed-in person clear their own flag after setting a new password (they can't update profiles otherwise).
create or replace function public.clear_password_change()
returns void language sql volatile security definer set search_path = '' as $$
  update public.profiles set must_change_password = false where user_id = (select auth.uid());
$$;

revoke all on function public.clear_password_change() from public, anon;
grant execute on function public.clear_password_change() to authenticated;
