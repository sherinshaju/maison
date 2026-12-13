-- MSM QR Menu — 0004 audit log + menu events (schema `internal`, not exposed).

create table if not exists internal.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  branch_id   uuid,
  old_values  jsonb,
  new_values  jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_entity_idx on internal.audit_logs (entity_type, entity_id, created_at desc);
create index if not exists audit_branch_idx on internal.audit_logs (branch_id, created_at desc);
create index if not exists audit_created_idx on internal.audit_logs (created_at desc);

-- Generic audit trigger: stores only changed fields on UPDATE (minus bookkeeping columns).
create or replace function private.audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  n jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  row_ jsonb := coalesce(n, o);
  ignore text[] := array['updated_at', 'updated_by', 'created_at', 'created_by'];
  diff_old jsonb := '{}';
  diff_new jsonb := '{}';
  k text;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(n) loop
      if not (k = any(ignore)) and (o -> k) is distinct from (n -> k) then
        diff_old := diff_old || jsonb_build_object(k, o -> k);
        diff_new := diff_new || jsonb_build_object(k, n -> k);
      end if;
    end loop;
    if diff_new = '{}' then return new; end if;
    o := diff_old; n := diff_new;
  end if;

  insert into internal.audit_logs (actor_id, action, entity_type, entity_id, branch_id, old_values, new_values)
  values (
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(row_ ->> 'id', row_ ->> 'product_id', row_ ->> 'offer_id', row_ ->> 'banner_id',
             row_ ->> 'category_id', row_ ->> 'user_id', row_ ->> 'role_id', row_ ->> 'branch_id'),
    case
      when tg_table_name = 'branches' then (row_ ->> 'id')::uuid
      when row_ ? 'branch_id' then (row_ ->> 'branch_id')::uuid
    end,
    o, n
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'branches', 'branch_translations', 'products', 'product_translations', 'categories', 'category_translations',
    'branch_products', 'offers', 'offer_translations', 'offer_branches', 'banners', 'banner_branches',
    'user_roles', 'user_branches', 'role_permissions', 'settings', 'profiles', 'product_media', 'media'
  ] loop
    execute format('drop trigger if exists %I on public.%I', t || '_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I
                    for each row execute function private.audit()', t || '_audit', t);
  end loop;
end $$;

-- ---------- menu events (first-party analytics, no personal data) ----------
create table if not exists internal.menu_events (
  id          bigint generated always as identity primary key,
  branch_id   uuid not null references public.branches(id) on delete cascade,
  event_type  text not null check (event_type in ('menu_open', 'category_view', 'product_view', 'offer_view',
                'banner_view', 'banner_click', 'review_click', 'language_switch')),
  product_id  uuid references public.products(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  offer_id    uuid references public.offers(id) on delete set null,
  banner_id   uuid references public.banners(id) on delete set null,
  source      text check (source in ('qr', 'link')),
  locale      public.app_locale,
  device_type text check (device_type in ('mobile', 'tablet', 'desktop')),
  created_at  timestamptz not null default now()
);
create index if not exists menu_events_branch_time_idx on internal.menu_events (branch_id, created_at desc);
create index if not exists menu_events_type_time_idx on internal.menu_events (event_type, created_at desc);

revoke all on schema internal from public, anon, authenticated;
revoke all on all tables in schema internal from public, anon, authenticated;
revoke all on function private.audit() from public;
