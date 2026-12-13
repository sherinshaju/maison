-- MSM QR Menu — 0007: a branch may not take another branch's old link (printed QR codes
-- for the old link must keep reaching the branch they were printed for).

create or replace function private.guard_slug_reuse()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.branch_slug_history h where h.old_slug = new.slug and h.branch_id <> new.id) then
    raise exception 'That link was used by another branch before. Choose a different one.' using errcode = '23505';
  end if;
  return new;
end $$;

drop trigger if exists branches_slug_reuse on public.branches;
create trigger branches_slug_reuse before insert or update of slug on public.branches
  for each row execute function private.guard_slug_reuse();

revoke all on function private.guard_slug_reuse() from public;

-- Nobody may remove "Manage users" from their own role (it would lock them out).
drop policy if exists "role perms write" on public.role_permissions;
create policy "role perms write" on public.role_permissions for all to authenticated
  using ((select private.has_permission('users.manage'))
         and role_id <> (select id from public.roles where key = 'super_admin')
         and not (permission_key = 'users.manage'
                  and role_id = (select ur.role_id from public.user_roles ur where ur.user_id = (select auth.uid()))))
  with check ((select private.has_permission('users.manage'))
         and role_id <> (select id from public.roles where key = 'super_admin'));
