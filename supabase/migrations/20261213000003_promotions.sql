-- MSM QR Menu — 0003 promotions: offers, banners, QR codes.
-- Scope rule (plan D12): global + no branch rows = all active branches; global + rows = those;
-- branch = its rows. Display-only: offers never change product prices (D18).

create table if not exists public.offers (
  id                uuid primary key default gen_random_uuid(),
  offer_type        public.offer_type not null default 'announcement',
  custom_type_label text,
  media_id          uuid references public.media(id) on delete restrict,
  start_at          timestamptz not null default now(),
  end_at            timestamptz,
  status            public.publish_status not null default 'draft',
  scope             public.content_scope not null default 'global',
  display_priority  integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid default auth.uid(),
  updated_by        uuid,
  constraint offers_window check (end_at is null or end_at > start_at)
);
alter table public.offers enable row level security;
create trigger offers_touch before update on public.offers
  for each row execute function private.touch_updated();
create index if not exists offers_live_idx on public.offers (status, start_at, end_at);

create table if not exists public.offer_translations (
  offer_id          uuid not null references public.offers(id) on delete cascade,
  locale            public.app_locale not null,
  title             text not null check (length(trim(title)) > 0),
  short_description text,
  description       text,
  terms             text,
  primary key (offer_id, locale)
);
alter table public.offer_translations enable row level security;

create table if not exists public.offer_branches (
  offer_id  uuid not null references public.offers(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  primary key (offer_id, branch_id)
);
alter table public.offer_branches enable row level security;
create index if not exists offer_branches_branch_idx on public.offer_branches (branch_id);

create table if not exists public.offer_products (
  offer_id   uuid not null references public.offers(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  primary key (offer_id, product_id)
);
alter table public.offer_products enable row level security;

create table if not exists public.banners (
  id            uuid primary key default gen_random_uuid(),
  media_id      uuid not null references public.media(id) on delete restrict,
  click_url     text check (click_url is null or click_url ~ '^https://'),
  start_at      timestamptz not null default now(),
  end_at        timestamptz,
  status        public.publish_status not null default 'draft',
  scope         public.content_scope not null default 'global',
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid default auth.uid(),
  updated_by    uuid,
  constraint banners_window check (end_at is null or end_at > start_at)
);
alter table public.banners enable row level security;
create trigger banners_touch before update on public.banners
  for each row execute function private.touch_updated();
create index if not exists banners_live_idx on public.banners (status, start_at, end_at);

create table if not exists public.banner_translations (
  banner_id uuid not null references public.banners(id) on delete cascade,
  locale    public.app_locale not null,
  title     text not null check (length(trim(title)) > 0),
  headline  text,
  subline   text,
  cta_label text,
  primary key (banner_id, locale)
);
alter table public.banner_translations enable row level security;

create table if not exists public.banner_branches (
  banner_id uuid not null references public.banners(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  primary key (banner_id, branch_id)
);
alter table public.banner_branches enable row level security;
create index if not exists banner_branches_branch_idx on public.banner_branches (branch_id);

-- QR artwork version per branch. The encoded URL is always the permanent branch URL (D16).
create table if not exists public.qr_codes (
  branch_id    uuid primary key references public.branches(id) on delete cascade,
  version      integer not null default 1 check (version > 0),
  generated_at timestamptz not null default now()
);
alter table public.qr_codes enable row level security;

create or replace function private.ensure_qr_row()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.qr_codes (branch_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger branches_qr after insert on public.branches
  for each row execute function private.ensure_qr_row();

-- ---------- who may edit a promotion ----------
-- Global content: *.manage_global. Branch content: *.manage_global, or *.manage_branch when every
-- target branch is one of the user's branches.
create or replace function private.can_manage_promo(kind text, p_scope public.content_scope, branch_list uuid[])
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_permission(kind || '.manage_global')
      or (p_scope = 'branch'
          and private.has_permission(kind || '.manage_branch')
          and coalesce(array_length(branch_list, 1), 0) > 0
          and not exists (select 1 from unnest(branch_list) b where not private.can_access_branch(b)))
$$;

create or replace function private.can_manage_offer(p_offer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_manage_promo('offers', o.scope,
           coalesce((select array_agg(ob.branch_id) from public.offer_branches ob where ob.offer_id = o.id), '{}'))
  from public.offers o where o.id = p_offer
$$;

create or replace function private.can_manage_banner(p_banner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_manage_promo('banners', b.scope,
           coalesce((select array_agg(bb.branch_id) from public.banner_branches bb where bb.banner_id = b.id), '{}'))
  from public.banners b where b.id = p_banner
$$;

revoke all on function private.ensure_qr_row(), private.can_manage_promo(text, public.content_scope, uuid[]),
  private.can_manage_offer(uuid), private.can_manage_banner(uuid) from public;
grant execute on function private.can_manage_promo(text, public.content_scope, uuid[]),
  private.can_manage_offer(uuid), private.can_manage_banner(uuid) to authenticated;
