-- MSM QR Menu — 0002 catalogue: categories, products, labels, media links, branch overrides.

create table if not exists public.categories (
  id             uuid primary key default gen_random_uuid(),
  parent_id      uuid references public.categories(id) on delete set null,
  image_media_id uuid references public.media(id) on delete restrict,
  icon           text,
  display_order  integer not null default 0,
  status         public.record_status not null default 'active',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid default auth.uid(),
  updated_by     uuid
);
alter table public.categories enable row level security;
create trigger categories_touch before update on public.categories
  for each row execute function private.touch_updated();
create index if not exists categories_status_order_idx on public.categories (status, display_order);

create table if not exists public.category_translations (
  category_id uuid not null references public.categories(id) on delete cascade,
  locale      public.app_locale not null,
  name        text not null check (length(trim(name)) > 0),
  description text,
  primary key (category_id, locale)
);
alter table public.category_translations enable row level security;

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.categories(id) on delete restrict,
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku           text unique,
  base_price    numeric(10, 2) not null check (base_price >= 0 and base_price < 100000),
  status        public.record_status not null default 'draft',
  is_featured   boolean not null default false,
  display_order integer not null default 0,
  tags          text[] not null default '{}',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid default auth.uid(),
  updated_by    uuid
);
alter table public.products enable row level security;
create trigger products_touch before update on public.products
  for each row execute function private.touch_updated();
create index if not exists products_status_cat_idx on public.products (status, category_id, display_order);

create table if not exists public.product_translations (
  product_id        uuid not null references public.products(id) on delete cascade,
  locale            public.app_locale not null,
  name              text not null check (length(trim(name)) > 0),
  short_description text,
  description       text,
  primary key (product_id, locale)
);
alter table public.product_translations enable row level security;

create table if not exists public.dietary_labels (
  key           text primary key check (key ~ '^[a-z_]+$'),
  name_en       text not null,
  name_ar       text not null,
  icon          text not null default 'leaf',
  display_order integer not null default 0
);
alter table public.dietary_labels enable row level security;

create table if not exists public.product_dietary_labels (
  product_id uuid not null references public.products(id) on delete cascade,
  label_key  text not null references public.dietary_labels(key) on delete cascade,
  primary key (product_id, label_key)
);
alter table public.product_dietary_labels enable row level security;

create table if not exists public.allergens (
  key           text primary key check (key ~ '^[a-z_]+$'),
  name_en       text not null,
  name_ar       text not null,
  display_order integer not null default 0
);
alter table public.allergens enable row level security;

create table if not exists public.product_allergens (
  product_id   uuid not null references public.products(id) on delete cascade,
  allergen_key text not null references public.allergens(key) on delete cascade,
  primary key (product_id, allergen_key)
);
alter table public.product_allergens enable row level security;

create table if not exists public.product_media (
  product_id    uuid not null references public.products(id) on delete cascade,
  media_id      uuid not null references public.media(id) on delete restrict,
  is_primary    boolean not null default false,
  display_order integer not null default 0,
  primary key (product_id, media_id)
);
alter table public.product_media enable row level security;
create unique index if not exists product_media_one_primary on public.product_media (product_id) where is_primary;

-- Branch overrides: assignment, availability, price. Never copy product content here.
create table if not exists public.branch_products (
  branch_id     uuid not null references public.branches(id) on delete cascade,
  product_id    uuid not null references public.products(id) on delete cascade,
  is_assigned   boolean not null default true,
  is_available  boolean not null default true,
  custom_price  numeric(10, 2) check (custom_price is null or (custom_price >= 0 and custom_price < 100000)),
  display_order integer,
  updated_at    timestamptz not null default now(),
  updated_by    uuid,
  primary key (branch_id, product_id)
);
alter table public.branch_products enable row level security;
create trigger branch_products_touch before update on public.branch_products
  for each row execute function private.touch_updated();
create index if not exists branch_products_menu_idx on public.branch_products (branch_id, is_assigned, is_available);
create index if not exists branch_products_product_idx on public.branch_products (product_id);

-- Column-level guards (RLS can't restrict columns):
--   price change → pricing.edit_branch · assignment → products.manage · availability → availability.edit
create or replace function private.guard_branch_product()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;  -- SQL editor / migrations
  if tg_op = 'INSERT' then
    if not private.has_permission('products.manage') then
      raise exception 'You do not have permission to assign products' using errcode = '42501';
    end if;
    if new.custom_price is not null and not private.has_permission('pricing.edit_branch') then
      raise exception 'You do not have permission to change branch prices' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.custom_price is distinct from old.custom_price and not private.has_permission('pricing.edit_branch') then
    raise exception 'You do not have permission to change branch prices' using errcode = '42501';
  end if;
  if new.is_assigned is distinct from old.is_assigned and not private.has_permission('products.manage') then
    raise exception 'You do not have permission to assign products' using errcode = '42501';
  end if;
  if new.is_available is distinct from old.is_available and not private.has_permission('availability.edit') then
    raise exception 'You do not have permission to change availability' using errcode = '42501';
  end if;
  if new.display_order is distinct from old.display_order and not private.has_permission('products.manage') then
    raise exception 'You do not have permission to reorder products' using errcode = '42501';
  end if;
  if new.branch_id <> old.branch_id or new.product_id <> old.product_id then
    raise exception 'Branch and product cannot be changed' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger branch_products_guard before insert or update on public.branch_products
  for each row execute function private.guard_branch_product();

-- Default price changes need pricing.edit_default.
create or replace function private.guard_product_price()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if new.base_price is distinct from old.base_price and not private.has_permission('pricing.edit_default') then
    raise exception 'You do not have permission to change default prices' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger products_price_guard before update of base_price on public.products
  for each row execute function private.guard_product_price();

-- Branch Managers with branches.edit_contact may only change contact fields.
create or replace function private.guard_branch_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null or private.has_permission('branches.manage') then return new; end if;
  if (new.slug, new.code, new.status, new.image_media_id, new.timezone, new.display_order)
     is distinct from (old.slug, old.code, old.status, old.image_media_id, old.timezone, old.display_order) then
    raise exception 'Only contact details can be changed with your permissions' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger branches_update_guard before update on public.branches
  for each row execute function private.guard_branch_update();
