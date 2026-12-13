-- MSM QR Menu — 0006 functions: public menu payload, redirects, events, admin reports, storage.

-- Is a promotion meant for this branch? (plan D12)
create or replace function private.promo_for_branch(p_scope public.content_scope, has_rows boolean, has_branch boolean)
returns boolean language sql immutable set search_path = '' as $$
  select (p_scope = 'global' and (not has_rows or has_branch)) or (p_scope = 'branch' and has_branch)
$$;

create or replace function private.media_json(m public.media)
returns jsonb language sql stable set search_path = '' as $$
  select case when m.id is null then null else jsonb_build_object(
    'id', m.id, 'type', m.media_type, 'path', m.storage_path, 'url', m.source_url,
    'width', m.width, 'height', m.height, 'alt_en', m.alt_en, 'alt_ar', m.alt_ar,
    'poster', (select jsonb_build_object('path', p.storage_path, 'url', p.source_url)
               from public.media p where p.id = m.poster_media_id)) end
$$;

-- ---------- the whole customer menu for one branch (maison-menu-engine §6) ----------
create or replace function public.public_branch_menu(p_slug text, p_locale public.app_locale default 'en')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  b public.branches;
  s public.settings;
  result jsonb;
begin
  select * into b from public.branches where slug = p_slug and status = 'active';
  if not found then return null; end if;
  select * into s from public.settings where id;

  with visible_products as (
    select p.*, bp.is_available, coalesce(bp.custom_price, p.base_price) as effective_price,
           coalesce(bp.display_order, p.display_order) as sort_order
    from public.products p
    join public.branch_products bp on bp.product_id = p.id and bp.branch_id = b.id and bp.is_assigned
    join public.categories c on c.id = p.category_id and c.status = 'active'
    where p.status = 'active' and (bp.is_available or s.show_sold_out)
  ),
  live_banners as (
    select bn.* from public.banners bn
    where bn.status = 'active' and bn.start_at <= now() and (bn.end_at is null or bn.end_at > now())
      and private.promo_for_branch(bn.scope,
            exists (select 1 from public.banner_branches x where x.banner_id = bn.id),
            exists (select 1 from public.banner_branches x where x.banner_id = bn.id and x.branch_id = b.id))
  ),
  live_offers as (
    select o.* from public.offers o
    where o.status = 'active' and o.start_at <= now() and (o.end_at is null or o.end_at > now())
      and private.promo_for_branch(o.scope,
            exists (select 1 from public.offer_branches x where x.offer_id = o.id),
            exists (select 1 from public.offer_branches x where x.offer_id = o.id and x.branch_id = b.id))
  ),
  upcoming as (
    select min(t) as next_change from (
      select bn.start_at as t from public.banners bn where bn.status = 'active' and bn.start_at > now()
      union all select bn.end_at from live_banners bn where bn.end_at is not null
      union all select o.start_at from public.offers o where o.status = 'active' and o.start_at > now()
      union all select o.end_at from live_offers o where o.end_at is not null
    ) x
  )
  select jsonb_build_object(
    'locale', p_locale,
    'branch', jsonb_build_object(
      'id', b.id, 'slug', b.slug, 'code', b.code, 'phone', b.phone, 'email', b.email,
      'maps_url', b.google_maps_url, 'review_url', b.google_review_url,
      'name', coalesce(bt.name, bte.name), 'address', coalesce(bt.address, bte.address),
      'opening_hours', coalesce(bt.opening_hours, bte.opening_hours)),
    'settings', jsonb_build_object('show_price_decimals', s.show_price_decimals, 'show_sold_out', s.show_sold_out),
    'banners', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', bn.id, 'click_url', bn.click_url,
        'title', coalesce(tl.title, te.title), 'headline', coalesce(tl.headline, te.headline),
        'subline', coalesce(tl.subline, te.subline), 'cta_label', coalesce(tl.cta_label, te.cta_label),
        'media', private.media_json(m)) order by bn.display_order, bn.start_at desc, bn.id)
      from live_banners bn
      join public.media m on m.id = bn.media_id
      left join public.banner_translations tl on tl.banner_id = bn.id and tl.locale = p_locale
      left join public.banner_translations te on te.banner_id = bn.id and te.locale = 'en'), '[]'),
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'type', o.offer_type, 'custom_type_label', o.custom_type_label, 'end_at', o.end_at,
        'title', coalesce(tl.title, te.title),
        'short_description', coalesce(tl.short_description, te.short_description),
        'description', coalesce(tl.description, te.description), 'terms', coalesce(tl.terms, te.terms),
        'media', private.media_json(m),
        'product_ids', coalesce((select jsonb_agg(op.product_id) from public.offer_products op where op.offer_id = o.id), '[]'))
        order by o.display_priority desc, o.start_at desc, o.id)
      from live_offers o
      left join public.media m on m.id = o.media_id
      left join public.offer_translations tl on tl.offer_id = o.id and tl.locale = p_locale
      left join public.offer_translations te on te.offer_id = o.id and te.locale = 'en'), '[]'),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'icon', c.icon, 'name', coalesce(tl.name, te.name),
        'description', coalesce(tl.description, te.description), 'media', private.media_json(m))
        order by c.display_order, coalesce(tl.name, te.name))
      from public.categories c
      left join public.media m on m.id = c.image_media_id
      left join public.category_translations tl on tl.category_id = c.id and tl.locale = p_locale
      left join public.category_translations te on te.category_id = c.id and te.locale = 'en'
      where c.status = 'active'
        and (s.show_empty_categories or exists (select 1 from visible_products vp where vp.category_id = c.id))), '[]'),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', vp.id, 'slug', vp.slug, 'category_id', vp.category_id,
        'name', coalesce(tl.name, te.name),
        'short_description', coalesce(tl.short_description, te.short_description),
        'description', coalesce(tl.description, te.description),
        'price', vp.effective_price, 'is_available', vp.is_available, 'is_featured', vp.is_featured,
        'labels', coalesce((select jsonb_agg(l.label_key) from public.product_dietary_labels l where l.product_id = vp.id), '[]'),
        'allergens', coalesce((select jsonb_agg(a.allergen_key) from public.product_allergens a where a.product_id = vp.id), '[]'),
        'media', coalesce((select jsonb_agg(private.media_json(m) order by pm.is_primary desc, pm.display_order)
                           from public.product_media pm join public.media m on m.id = pm.media_id
                           where pm.product_id = vp.id), '[]'))
        order by vp.sort_order, coalesce(tl.name, te.name))
      from visible_products vp
      left join public.product_translations tl on tl.product_id = vp.id and tl.locale = p_locale
      left join public.product_translations te on te.product_id = vp.id and te.locale = 'en'), '[]'),
    'labels', coalesce((select jsonb_object_agg(l.key, jsonb_build_object('name',
                 case when p_locale = 'ar' then l.name_ar else l.name_en end, 'icon', l.icon))
               from public.dietary_labels l), '{}'),
    'allergens', coalesce((select jsonb_object_agg(a.key, case when p_locale = 'ar' then a.name_ar else a.name_en end)
               from public.allergens a), '{}'),
    'next_change', (select next_change from upcoming)
  ) into result
  from (select 1) one
  left join public.branch_translations bt on bt.branch_id = b.id and bt.locale = p_locale
  left join public.branch_translations bte on bte.branch_id = b.id and bte.locale = 'en';

  return result;
end $$;

-- Old slug → current slug (printed QR codes keep working after a rename).
create or replace function public.branch_current_slug(p_slug text)
returns text language sql stable security definer set search_path = '' as $$
  select b.slug from public.branch_slug_history h
  join public.branches b on b.id = h.branch_id
  where h.old_slug = p_slug
$$;

-- Active branch slugs (for static generation and sitemaps).
create or replace function public.public_branch_slugs()
returns setof text language sql stable security definer set search_path = '' as $$
  select slug from public.branches where status = 'active' order by display_order, slug
$$;

-- Active branches with names (the root page lists them for visitors who arrive without a QR code).
create or replace function public.public_branches(p_locale public.app_locale default 'en')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', b.slug, 'name', coalesce(tl.name, te.name),
           'address', coalesce(tl.address, te.address)) order by b.display_order, b.slug), '[]')
  from public.branches b
  left join public.branch_translations tl on tl.branch_id = b.id and tl.locale = p_locale
  left join public.branch_translations te on te.branch_id = b.id and te.locale = 'en'
  where b.status = 'active'
$$;

-- ---------- analytics ingestion (called by /api/events after validation + rate limit) ----------
create or replace function public.log_menu_events(p_events jsonb)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare n integer;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 50 then return 0; end if;
  insert into internal.menu_events (branch_id, event_type, product_id, category_id, offer_id, banner_id, source, locale, device_type)
  select e.branch_id, e.event_type,
         (select p.product_id from public.branch_products p where p.branch_id = e.branch_id and p.product_id = e.product_id),
         (select c.id from public.categories c where c.id = e.category_id),
         (select o.id from public.offers o where o.id = e.offer_id),
         (select bn.id from public.banners bn where bn.id = e.banner_id),
         case when e.source in ('qr', 'link') then e.source end,
         case when e.locale in ('en', 'ar') then e.locale::public.app_locale end,
         case when e.device_type in ('mobile', 'tablet', 'desktop') then e.device_type end
  from jsonb_to_recordset(p_events) as e(branch_id uuid, event_type text, product_id uuid, category_id uuid,
                                         offer_id uuid, banner_id uuid, source text, locale text, device_type text)
  join public.branches b on b.id = e.branch_id and b.status = 'active'
  where e.event_type in ('menu_open', 'category_view', 'product_view', 'offer_view', 'banner_view',
                         'banner_click', 'review_click', 'language_switch');
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- admin: audit log ----------
create or replace function public.admin_audit_log(
  p_entity_type text default null, p_branch uuid default null, p_actor uuid default null,
  p_from timestamptz default null, p_to timestamptz default null, p_limit integer default 50, p_offset integer default 0)
returns table (id bigint, created_at timestamptz, actor_id uuid, actor_email text, action text, entity_type text,
               entity_id text, branch_id uuid, old_values jsonb, new_values jsonb, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_permission('audit.view') then
    raise exception 'You do not have permission to view the audit log' using errcode = '42501';
  end if;
  return query
    select a.id, a.created_at, a.actor_id, p.email, a.action, a.entity_type, a.entity_id, a.branch_id,
           a.old_values, a.new_values, count(*) over ()
    from internal.audit_logs a
    left join public.profiles p on p.user_id = a.actor_id
    where (p_entity_type is null or a.entity_type = p_entity_type)
      and (p_branch is null or a.branch_id = p_branch)
      and (p_actor is null or a.actor_id = p_actor)
      and (p_from is null or a.created_at >= p_from)
      and (p_to is null or a.created_at < p_to)
    order by a.created_at desc, a.id desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;

-- Last edit per product per branch, for the pricing table's "last updated".
create or replace function public.admin_recent_changes(p_limit integer default 8)
returns table (created_at timestamptz, actor_email text, action text, entity_type text, entity_id text, new_values jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return query
    select a.created_at, p.email, a.action, a.entity_type, a.entity_id, a.new_values
    from internal.audit_logs a left join public.profiles p on p.user_id = a.actor_id
    where a.entity_type in ('products', 'branch_products', 'offers', 'banners', 'categories')
      and (a.branch_id is null or private.can_access_branch(a.branch_id))
    order by a.created_at desc limit least(greatest(p_limit, 1), 50);
end $$;

-- ---------- admin: analytics (spec §14) ----------
create or replace function public.admin_analytics(p_from timestamptz, p_to timestamptz, p_branch uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  allowed uuid[];
  result jsonb;
begin
  if private.has_permission('analytics.view_all') then
    allowed := case when p_branch is null then (select array_agg(id) from public.branches) else array[p_branch] end;
  elsif private.has_permission('analytics.view_branch') then
    allowed := (select array_agg(x) from private.branch_ids() x where p_branch is null or x = p_branch);
  else
    raise exception 'You do not have permission to view analytics' using errcode = '42501';
  end if;

  with ev as (
    select * from internal.menu_events
    where created_at >= p_from and created_at < p_to and branch_id = any(coalesce(allowed, '{}'))
  )
  select jsonb_build_object(
    'scans', (select count(*) from ev where event_type = 'menu_open' and source = 'qr'),
    'opens', (select count(*) from ev where event_type = 'menu_open'),
    'product_views', (select count(*) from ev where event_type = 'product_view'),
    'review_clicks', (select count(*) from ev where event_type = 'review_click'),
    'by_branch', coalesce((select jsonb_agg(jsonb_build_object('branch_id', branch_id, 'scans', n) order by n desc)
                 from (select branch_id, count(*) n from ev where event_type = 'menu_open' group by branch_id) x), '[]'),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'opens', n) order by d)
                 from (select (created_at at time zone 'Asia/Dubai')::date d, count(*) n
                       from ev where event_type = 'menu_open' group by 1) x), '[]'),
    'top_products', coalesce((select jsonb_agg(jsonb_build_object('product_id', product_id, 'views', n) order by n desc)
                 from (select product_id, count(*) n from ev where event_type = 'product_view' and product_id is not null
                       group by product_id order by n desc limit 10) x), '[]'),
    'top_categories', coalesce((select jsonb_agg(jsonb_build_object('category_id', category_id, 'views', n) order by n desc)
                 from (select category_id, count(*) n from ev where event_type = 'category_view' and category_id is not null
                       group by category_id order by n desc limit 10) x), '[]'),
    'devices', coalesce((select jsonb_object_agg(coalesce(device_type, 'unknown'), n)
                 from (select device_type, count(*) n from ev where event_type = 'menu_open' group by device_type) x), '{}'),
    'promotions', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'id', pid, 'views', v, 'clicks', c))
                 from (select 'offer' kind, offer_id pid, count(*) filter (where event_type = 'offer_view') v, 0::bigint c
                       from ev where offer_id is not null group by offer_id
                       union all
                       select 'banner', banner_id, count(*) filter (where event_type = 'banner_view'),
                              count(*) filter (where event_type = 'banner_click')
                       from ev where banner_id is not null group by banner_id) x), '[]')
  ) into result;
  return result;
end $$;

-- ---------- one-time bootstrap: run in the SQL editor ----------
-- select private.grant_super_admin('you@example.com');
create or replace function private.grant_super_admin(p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then return 'No auth user with that email. Create it in Authentication › Users first.'; end if;
  insert into public.profiles (user_id, email) values (uid, p_email) on conflict (user_id) do nothing;
  insert into public.user_roles (user_id, role_id)
  values (uid, (select id from public.roles where key = 'super_admin'))
  on conflict (user_id) do update set role_id = excluded.role_id;
  return 'Super Admin granted to ' || p_email;
end $$;

-- ---------- grants ----------
revoke all on function public.public_branch_menu(text, public.app_locale), public.branch_current_slug(text),
  public.public_branch_slugs(), public.public_branches(public.app_locale), public.log_menu_events(jsonb), public.admin_audit_log(text, uuid, uuid, timestamptz, timestamptz, integer, integer),
  public.admin_recent_changes(integer), public.admin_analytics(timestamptz, timestamptz, uuid) from public;
grant execute on function public.public_branch_menu(text, public.app_locale), public.branch_current_slug(text),
  public.public_branch_slugs(), public.public_branches(public.app_locale), public.log_menu_events(jsonb) to anon, authenticated;
grant execute on function public.admin_audit_log(text, uuid, uuid, timestamptz, timestamptz, integer, integer),
  public.admin_recent_changes(integer), public.admin_analytics(timestamptz, timestamptz, uuid) to authenticated;
revoke all on function private.grant_super_admin(text), private.promo_for_branch(public.content_scope, boolean, boolean),
  private.media_json(public.media) from public, anon, authenticated;

-- ---------- storage: media bucket (public read, managed writes) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 31457280, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media objects read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.is_staff()));
create policy "media objects insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (
    (select private.has_permission('media.manage'))
    or ((storage.foldername(name))[1] = 'branches'
        and ((select private.has_permission('banners.manage_branch')) or (select private.has_permission('offers.manage_branch')))
        and (select private.can_access_branch(((storage.foldername(name))[2])::uuid)))));
create policy "media objects update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.has_permission('media.manage')));
create policy "media objects delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (
    (select private.has_permission('media.manage'))
    or ((storage.foldername(name))[1] = 'branches'
        and ((select private.has_permission('banners.manage_branch')) or (select private.has_permission('offers.manage_branch')))
        and (select private.can_access_branch(((storage.foldername(name))[2])::uuid)))));
