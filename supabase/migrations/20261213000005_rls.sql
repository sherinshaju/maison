-- MSM QR Menu — 0005 grants + RLS policies (maison-supabase-security §3).
-- anon gets NO table access: the public menu is read through public_branch_menu() (0006).

revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------- reference data readable by any staff ----------
do $$
declare t text;
begin
  foreach t in array array['permissions', 'dietary_labels', 'allergens', 'settings', 'qr_codes',
                           'branch_slug_history'] loop
    execute format('create policy "staff read %1$s" on public.%1$I for select to authenticated
                    using ((select private.is_staff()))', t);
  end loop;
end $$;

create policy "settings update" on public.settings for update to authenticated
  using ((select private.has_permission('settings.manage')))
  with check ((select private.has_permission('settings.manage')));

create policy "qr update" on public.qr_codes for update to authenticated
  using ((select private.has_permission('qr.manage'))) with check ((select private.has_permission('qr.manage')));

create policy "labels manage" on public.dietary_labels for all to authenticated
  using ((select private.has_permission('settings.manage'))) with check ((select private.has_permission('settings.manage')));
create policy "allergens manage" on public.allergens for all to authenticated
  using ((select private.has_permission('settings.manage'))) with check ((select private.has_permission('settings.manage')));

-- ---------- branches ----------
create policy "branches read" on public.branches for select to authenticated
  using ((select private.can_access_branch(id)));
create policy "branches insert" on public.branches for insert to authenticated
  with check ((select private.has_permission('branches.manage')));
create policy "branches update" on public.branches for update to authenticated
  using ((select private.has_permission('branches.manage'))
         or ((select private.has_permission('branches.edit_contact')) and (select private.can_access_branch(id))))
  with check ((select private.has_permission('branches.manage'))
         or ((select private.has_permission('branches.edit_contact')) and (select private.can_access_branch(id))));

create policy "branch tr read" on public.branch_translations for select to authenticated
  using ((select private.can_access_branch(branch_id)));
create policy "branch tr write" on public.branch_translations for all to authenticated
  using ((select private.has_permission('branches.manage'))
         or ((select private.has_permission('branches.edit_contact')) and (select private.can_access_branch(branch_id))))
  with check ((select private.has_permission('branches.manage'))
         or ((select private.has_permission('branches.edit_contact')) and (select private.can_access_branch(branch_id))));

-- ---------- people ----------
create policy "profiles read" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('users.manage')));
create policy "profiles update" on public.profiles for update to authenticated
  using ((select private.has_permission('users.manage'))) with check ((select private.has_permission('users.manage')));

create policy "roles read" on public.roles for select to authenticated using ((select private.is_staff()));
create policy "roles write" on public.roles for all to authenticated
  using ((select private.has_permission('users.manage')) and not is_system)
  with check ((select private.has_permission('users.manage')) and not is_system);

create policy "role perms read" on public.role_permissions for select to authenticated using ((select private.is_staff()));
-- Super Admin's own permissions are fixed so nobody can lock the platform.
create policy "role perms write" on public.role_permissions for all to authenticated
  using ((select private.has_permission('users.manage'))
         and role_id <> (select id from public.roles where key = 'super_admin'))
  with check ((select private.has_permission('users.manage'))
         and role_id <> (select id from public.roles where key = 'super_admin'));

create policy "user roles read" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('users.manage')));
create policy "user roles write" on public.user_roles for all to authenticated
  using ((select private.has_permission('users.manage')) and user_id <> (select auth.uid()))
  with check ((select private.has_permission('users.manage')) and user_id <> (select auth.uid()));

create policy "user branches read" on public.user_branches for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('users.manage')));
create policy "user branches write" on public.user_branches for all to authenticated
  using ((select private.has_permission('users.manage'))) with check ((select private.has_permission('users.manage')));

-- ---------- media ----------
create policy "media read" on public.media for select to authenticated using ((select private.is_staff()));
create policy "media insert" on public.media for insert to authenticated
  with check ((select private.has_permission('media.manage'))
              or (select private.has_permission('banners.manage_branch'))
              or (select private.has_permission('offers.manage_branch')));
create policy "media update" on public.media for update to authenticated
  using ((select private.has_permission('media.manage'))) with check ((select private.has_permission('media.manage')));
create policy "media delete" on public.media for delete to authenticated
  using ((select private.has_permission('media.manage')));

-- ---------- catalogue (readable by all staff, written by managers) ----------
do $$
declare t text; perm text;
begin
  for t, perm in values
    ('categories', 'categories.manage'), ('category_translations', 'categories.manage'),
    ('products', 'products.manage'), ('product_translations', 'products.manage'),
    ('product_dietary_labels', 'products.manage'), ('product_allergens', 'products.manage'),
    ('product_media', 'products.manage')
  loop
    execute format('create policy "staff read %1$s" on public.%1$I for select to authenticated
                    using ((select private.is_staff()))', t);
    execute format('create policy "manage %1$s" on public.%1$I for all to authenticated
                    using ((select private.has_permission(%2$L))) with check ((select private.has_permission(%2$L)))', t, perm);
  end loop;
end $$;

-- ---------- branch overrides (column guards in 0002 trigger) ----------
create policy "bp read" on public.branch_products for select to authenticated
  using ((select private.can_access_branch(branch_id)));
create policy "bp insert" on public.branch_products for insert to authenticated
  with check ((select private.can_access_branch(branch_id)) and (select private.has_permission('products.manage')));
create policy "bp update" on public.branch_products for update to authenticated
  using ((select private.can_access_branch(branch_id)))
  with check ((select private.can_access_branch(branch_id)));

-- ---------- offers ----------
create policy "offers read" on public.offers for select to authenticated using ((select private.is_staff()));
create policy "offers insert" on public.offers for insert to authenticated
  with check ((select private.has_permission('offers.manage_global'))
              or (scope = 'branch' and (select private.has_permission('offers.manage_branch'))));
create policy "offers update" on public.offers for update to authenticated
  using ((select private.can_manage_offer(id)))
  with check ((select private.has_permission('offers.manage_global'))
              or (scope = 'branch' and (select private.has_permission('offers.manage_branch'))));
create policy "offers delete" on public.offers for delete to authenticated
  using ((select private.can_manage_offer(id)));

create policy "offer tr read" on public.offer_translations for select to authenticated using ((select private.is_staff()));
create policy "offer tr write" on public.offer_translations for all to authenticated
  using ((select private.can_manage_offer(offer_id)))
  with check ((select private.can_manage_offer(offer_id)));

create policy "offer br read" on public.offer_branches for select to authenticated using ((select private.is_staff()));
create policy "offer br write" on public.offer_branches for all to authenticated
  using ((select private.has_permission('offers.manage_global'))
         or ((select private.has_permission('offers.manage_branch')) and (select private.can_access_branch(branch_id))))
  with check ((select private.has_permission('offers.manage_global'))
         or ((select private.has_permission('offers.manage_branch')) and (select private.can_access_branch(branch_id))));

create policy "offer prod read" on public.offer_products for select to authenticated using ((select private.is_staff()));
create policy "offer prod write" on public.offer_products for all to authenticated
  using ((select private.can_manage_offer(offer_id))) with check ((select private.can_manage_offer(offer_id)));

-- ---------- banners ----------
create policy "banners read" on public.banners for select to authenticated using ((select private.is_staff()));
create policy "banners insert" on public.banners for insert to authenticated
  with check ((select private.has_permission('banners.manage_global'))
              or (scope = 'branch' and (select private.has_permission('banners.manage_branch'))));
create policy "banners update" on public.banners for update to authenticated
  using ((select private.can_manage_banner(id)))
  with check ((select private.has_permission('banners.manage_global'))
              or (scope = 'branch' and (select private.has_permission('banners.manage_branch'))));
create policy "banners delete" on public.banners for delete to authenticated
  using ((select private.can_manage_banner(id)));

create policy "banner tr read" on public.banner_translations for select to authenticated using ((select private.is_staff()));
create policy "banner tr write" on public.banner_translations for all to authenticated
  using ((select private.can_manage_banner(banner_id)))
  with check ((select private.can_manage_banner(banner_id)));

create policy "banner br read" on public.banner_branches for select to authenticated using ((select private.is_staff()));
create policy "banner br write" on public.banner_branches for all to authenticated
  using ((select private.has_permission('banners.manage_global'))
         or ((select private.has_permission('banners.manage_branch')) and (select private.can_access_branch(branch_id))))
  with check ((select private.has_permission('banners.manage_global'))
         or ((select private.has_permission('banners.manage_branch')) and (select private.can_access_branch(branch_id))));
