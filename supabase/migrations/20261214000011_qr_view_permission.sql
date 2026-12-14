-- MSM QR Menu — 0011: viewing and downloading QR codes becomes its own permission (owner's request,
-- 14 Dec 2026: each role sees only what its permissions allow). Before this, any role, Staff included,
-- could open QR codes. Defaults follow the access matrix: Super Admin, Menu Manager, Branch Manager (own
-- branches). Staff gets none. Super Admins can change this in Users & roles › Roles & permissions.

insert into public.permissions (key, label, group_name, sort_order)
values ('qr.view', 'View and download QR codes', 'Branches', 41)
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_key)
select r.id, 'qr.view' from public.roles r where r.key in ('super_admin', 'menu_manager', 'branch_manager')
on conflict do nothing;
