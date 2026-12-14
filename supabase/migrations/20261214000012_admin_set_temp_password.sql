-- MSM QR Menu — 0012: admins give someone a new temporary password from Users & roles (e.g. they forgot
-- theirs), without the Supabase secret key. Same approach as 0010. The person is signed out everywhere and
-- must choose their own password at next sign-in (must_change_password, 0009).

create or replace function public.admin_set_temp_password(p_user_id uuid, p_password text)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_target_role text;
begin
  if (select auth.uid()) is null or not private.has_permission('users.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'self' using errcode = '42501';
  end if;
  if length(coalesce(p_password, '')) < 10 or length(p_password) > 72 then
    raise exception 'weak_password' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where user_id = p_user_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  -- Only a Super Admin can reset another Super Admin.
  select r.key into v_target_role
    from public.user_roles ur join public.roles r on r.id = ur.role_id
   where ur.user_id = p_user_id;
  if v_target_role = 'super_admin' and private.role_key() <> 'super_admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
   where id = p_user_id;

  -- Sign them out on every device (refresh tokens go with their sessions). Access tokens already issued
  -- expire within the hour; admin pages re-read the profile, so the forced password change applies at once.
  delete from auth.sessions where user_id = p_user_id;

  update public.profiles set must_change_password = true where user_id = p_user_id;
end $$;

revoke all on function public.admin_set_temp_password(uuid, text) from public, anon;
grant execute on function public.admin_set_temp_password(uuid, text) to authenticated;
