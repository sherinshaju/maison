-- MSM QR Menu — 0001 foundation: schemas, enums, branches, people, roles, settings.
-- Architecture plan §6. RLS is enabled here; policies live in 0005.

create extension if not exists pgcrypto;

create schema if not exists private;   -- helper functions, never exposed
create schema if not exists internal;  -- audit + analytics, never exposed

-- ---------- enums ----------
do $$ begin
  create type public.record_status  as enum ('draft', 'active', 'archived');
  create type public.branch_status  as enum ('active', 'inactive');
  create type public.publish_status as enum ('draft', 'active', 'inactive');
  create type public.content_scope  as enum ('global', 'branch');
  create type public.media_type     as enum ('image', 'video');
  create type public.app_locale     as enum ('en', 'ar');
  create type public.offer_type     as enum ('percentage', 'fixed_amount', 'bogo', 'combo',
                                             'special_menu', 'festive', 'announcement', 'custom');
exception when duplicate_object then null; end $$;

-- ---------- generic triggers ----------
create or replace function private.touch_updated()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;

-- ---------- media (needed by branches/categories FKs) ----------
create table if not exists public.media (
  id              uuid primary key default gen_random_uuid(),
  storage_path    text unique,
  source_url      text,
  media_type      public.media_type not null default 'image',
  mime_type       text not null,
  file_size       integer check (file_size is null or file_size > 0),
  width           integer,
  height          integer,
  alt_en          text,
  alt_ar          text,
  tags            text[] not null default '{}',
  poster_media_id uuid references public.media(id) on delete set null,
  uploaded_by     uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  constraint media_has_location check (storage_path is not null or source_url is not null),
  constraint media_source_https check (source_url is null or source_url ~ '^https://')
);
alter table public.media enable row level security;

-- ---------- branches ----------
create table if not exists public.branches (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                      and slug not in ('admin', 'api', 'ar', 'en', 'privacy', 'health', '_next')),
  code              text not null unique check (code ~ '^[A-Z0-9]{2,8}$'),
  status            public.branch_status not null default 'active',
  phone             text,
  email             text,
  google_maps_url   text check (google_maps_url is null or google_maps_url ~ '^https://'),
  google_review_url text check (google_review_url is null or google_review_url ~ '^https://'),
  image_media_id    uuid references public.media(id) on delete set null,
  timezone          text not null default 'Asia/Dubai',
  display_order     integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid default auth.uid(),
  updated_by        uuid
);
alter table public.branches enable row level security;
create trigger branches_touch before update on public.branches
  for each row execute function private.touch_updated();

create table if not exists public.branch_translations (
  branch_id     uuid not null references public.branches(id) on delete cascade,
  locale        public.app_locale not null,
  name          text not null check (length(trim(name)) > 0),
  address       text,
  opening_hours text,
  primary key (branch_id, locale)
);
alter table public.branch_translations enable row level security;

create table if not exists public.branch_slug_history (
  old_slug   text primary key,
  branch_id  uuid not null references public.branches(id) on delete cascade,
  changed_at timestamptz not null default now()
);
alter table public.branch_slug_history enable row level security;

create or replace function private.remember_old_slug()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.slug is distinct from old.slug then
    insert into public.branch_slug_history (old_slug, branch_id)
    values (old.slug, old.id)
    on conflict (old_slug) do update set branch_id = excluded.branch_id, changed_at = now();
    delete from public.branch_slug_history where old_slug = new.slug;
  end if;
  return new;
end $$;
create trigger branches_slug_history after update of slug on public.branches
  for each row execute function private.remember_old_slug();

-- ---------- people, roles, permissions ----------
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  status     text not null default 'active' check (status in ('active', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.profiles enable row level security;
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated();

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create table if not exists public.roles (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z_]+$'),
  name        text not null,
  scope       text not null check (scope in ('global', 'branch')),
  description text,
  is_system   boolean not null default false
);
alter table public.roles enable row level security;

create table if not exists public.permissions (
  key         text primary key,
  label       text not null,
  group_name  text not null,
  sort_order  integer not null default 0
);
alter table public.permissions enable row level security;

create table if not exists public.role_permissions (
  role_id        uuid not null references public.roles(id) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_id, permission_key)
);
alter table public.role_permissions enable row level security;

-- One role per user (spec §17 users.role_id).
create table if not exists public.user_roles (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict
);
alter table public.user_roles enable row level security;
create index if not exists user_roles_role_idx on public.user_roles (role_id);

create table if not exists public.user_branches (
  user_id   uuid not null references public.profiles(user_id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  primary key (user_id, branch_id)
);
alter table public.user_branches enable row level security;
create index if not exists user_branches_branch_idx on public.user_branches (branch_id);

-- ---------- settings (single row) ----------
create table if not exists public.settings (
  id                    boolean primary key default true check (id),
  show_sold_out         boolean not null default true,
  show_empty_categories boolean not null default false,
  show_price_decimals   boolean not null default false,
  updated_at            timestamptz not null default now(),
  updated_by            uuid
);
alter table public.settings enable row level security;
create trigger settings_touch before update on public.settings
  for each row execute function private.touch_updated();
insert into public.settings (id) values (true) on conflict do nothing;

-- ---------- authorization helpers ----------
create or replace function private.role_key()
returns text language sql stable security definer set search_path = '' as $$
  select r.key from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  join public.profiles p on p.user_id = ur.user_id and p.status = 'active'
  where ur.user_id = (select auth.uid())
$$;

-- Super Admins must have completed MFA (aal2) before any permission applies.
create or replace function private.mfa_ok()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(private.role_key(), '') <> 'super_admin'
      or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;

create or replace function private.has_permission(perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.mfa_ok() and exists (
    select 1 from public.user_roles ur
    join public.profiles p on p.user_id = ur.user_id and p.status = 'active'
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = (select auth.uid()) and rp.permission_key = perm
  )
$$;

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.role_key() is not null and private.mfa_ok()
$$;

create or replace function private.is_global_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.mfa_ok() and exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id and r.scope = 'global'
    join public.profiles p on p.user_id = ur.user_id and p.status = 'active'
    where ur.user_id = (select auth.uid())
  )
$$;

create or replace function private.branch_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select ub.branch_id from public.user_branches ub where ub.user_id = (select auth.uid())
$$;

create or replace function private.can_access_branch(b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_global_user()
      or (private.is_staff() and b in (select private.branch_ids()))
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated, anon;
grant execute on function private.role_key(), private.mfa_ok(), private.has_permission(text),
  private.is_staff(), private.is_global_user(), private.branch_ids(), private.can_access_branch(uuid)
  to authenticated;
