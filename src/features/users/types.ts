export type RoleScope = 'global' | 'branch';

export type RoleRow = { id: string; key: string; name: string; scope: RoleScope; description: string | null; is_system: boolean };

export type PermissionRow = { key: string; label: string; group_name: string; sort_order: number };

export type UserRow = {
  id: string;
  email: string;
  name: string;
  status: 'active' | 'disabled';
  roleId: string | null;
  branchIds: string[];
  createdAt: string;
};

/** role id → permission keys */
export type Grants = Record<string, string[]>;

export type UsersData = { users: UserRow[]; roles: RoleRow[]; permissions: PermissionRow[]; grants: Grants };
