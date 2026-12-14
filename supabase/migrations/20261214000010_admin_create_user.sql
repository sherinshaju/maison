-- MSM QR Menu — 0010: admins add people from the Users screen without the Supabase secret key.
-- Owner's decision (14 Dec 2026): the app server holds no service-role key, so account creation runs
-- here, in one transaction, with the same checks the server action makes. Needs 0009 (must_change_password).
--
-- Writes auth.users + auth.identities directly (Supabase's documented columns as of Dec 2026). Token columns
-- are set to '' because Supabase Auth can't read NULL there. If Supabase changes its auth schema, sign-in
-- for new accounts is the thing to re-test.

create or replace function public.admin_create_user(
  p_email      text,
  p_password   text,
  p_full_name  text,
  p_role_id    uuid,
  p_branch_ids uuid[]
) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email    text := lower(trim(coalesce(p_email, '')));
  v_name     text := nullif(trim(coalesce(p_full_name, '')), '');
  v_role     public.roles%rowtype;
  v_branches uuid[] := coalesce((select array_agg(distinct b) from unnest(p_branch_ids) b), '{}');
  v_id       uuid := gen_random_uuid();
  v_now      timestamptz := now();
  b          uuid;
begin
  -- Who is asking (permission check reads the tables, not the JWT's cached claims).
  if (select auth.uid()) is null or not private.has_permission('users.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if length(coalesce(p_password, '')) < 10 or length(p_password) > 72 then
    raise exception 'weak_password' using errcode = '22023';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'email_exists' using errcode = '23505';
  end if;

  select * into v_role from public.roles where id = p_role_id;
  if not found then
    raise exception 'invalid_role' using errcode = '22023';
  end if;
  -- Only a Super Admin can make another Super Admin.
  if v_role.key = 'super_admin' and private.role_key() <> 'super_admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_role.scope = 'global' then
    v_branches := '{}';
  else
    if cardinality(v_branches) = 0 then
      raise exception 'branch_required' using errcode = '22023';
    end if;
    foreach b in array v_branches loop
      if not exists (select 1 from public.branches br where br.id = b) or not private.can_access_branch(b) then
        raise exception 'invalid_branch' using errcode = '22023';
      end if;
    end loop;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), v_now,
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    case when v_name is null then '{}'::jsonb else jsonb_build_object('full_name', v_name) end,
    v_now, v_now, '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', null, v_now, v_now
  );

  -- The profile row comes from the on_auth_user_created trigger (0001).
  update public.profiles
     set full_name = coalesce(v_name, full_name), must_change_password = true
   where user_id = v_id;

  insert into public.user_roles (user_id, role_id) values (v_id, v_role.id);
  insert into public.user_branches (user_id, branch_id) select v_id, unnest(v_branches);

  return v_id;
end $$;

revoke all on function public.admin_create_user(text, text, text, uuid, uuid[]) from public, anon;
grant execute on function public.admin_create_user(text, text, text, uuid, uuid[]) to authenticated;
