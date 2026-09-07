import { RESOURCE, ACTION } from 'src/commons/constants';

export type PermissionData = {
  name: string;
  key: string;
  resource: string;
  action: string;
  description: string;
};

export const PERMISSIONS_DATA: PermissionData[] = [
  // Dashboard
  {
    name: 'View Dashboard',
    key: `${RESOURCE.DASHBOARD}.${ACTION.VIEW}`,
    resource: RESOURCE.DASHBOARD,
    action: ACTION.VIEW,
    description: 'View Dashboard',
  },
  {
    name: 'Read Dashboard',
    key: `${RESOURCE.DASHBOARD}.${ACTION.READ}`,
    resource: RESOURCE.DASHBOARD,
    action: ACTION.READ,
    description: 'Read Dashboard',
  },

  // Menu Groups
  {
    name: 'View Menu Group',
    key: `${RESOURCE.MENU_GROUP}.${ACTION.VIEW}`,
    resource: RESOURCE.MENU_GROUP,
    action: ACTION.VIEW,
    description: 'View Menu Group',
  },
  {
    name: 'Read Menu Group',
    key: `${RESOURCE.MENU_GROUP}.${ACTION.READ}`,
    resource: RESOURCE.MENU_GROUP,
    action: ACTION.READ,
    description: 'Read Menu Group',
  },
  {
    name: 'Create Menu Group',
    key: `${RESOURCE.MENU_GROUP}.${ACTION.CREATE}`,
    resource: RESOURCE.MENU_GROUP,
    action: ACTION.CREATE,
    description: 'Create Menu Group',
  },
  {
    name: 'Update Menu Group',
    key: `${RESOURCE.MENU_GROUP}.${ACTION.UPDATE}`,
    resource: RESOURCE.MENU_GROUP,
    action: ACTION.UPDATE,
    description: 'Update Menu Group',
  },
  {
    name: 'Delete Menu Group',
    key: `${RESOURCE.MENU_GROUP}.${ACTION.DELETE}`,
    resource: RESOURCE.MENU_GROUP,
    action: ACTION.DELETE,
    description: 'Delete Menu Group',
  },

  // Menus
  {
    name: 'View Menu',
    key: `${RESOURCE.MENU}.${ACTION.VIEW}`,
    resource: RESOURCE.MENU,
    action: ACTION.VIEW,
    description: 'View Menu',
  },
  {
    name: 'Read Menu',
    key: `${RESOURCE.MENU}.${ACTION.READ}`,
    resource: RESOURCE.MENU,
    action: ACTION.READ,
    description: 'Read Menu',
  },
  {
    name: 'Create Menu',
    key: `${RESOURCE.MENU}.${ACTION.CREATE}`,
    resource: RESOURCE.MENU,
    action: ACTION.CREATE,
    description: 'Create Menu',
  },
  {
    name: 'Update Menu',
    key: `${RESOURCE.MENU}.${ACTION.UPDATE}`,
    resource: RESOURCE.MENU,
    action: ACTION.UPDATE,
    description: 'Update Menu',
  },
  {
    name: 'Delete Menu',
    key: `${RESOURCE.MENU}.${ACTION.DELETE}`,
    resource: RESOURCE.MENU,
    action: ACTION.DELETE,
    description: 'Delete Menu',
  },

  // Permissions
  {
    name: 'View Permission',
    key: `${RESOURCE.PERMISSION}.${ACTION.VIEW}`,
    resource: RESOURCE.PERMISSION,
    action: ACTION.VIEW,
    description: 'View Permission',
  },
  {
    name: 'Read Permission',
    key: `${RESOURCE.PERMISSION}.${ACTION.READ}`,
    resource: RESOURCE.PERMISSION,
    action: ACTION.READ,
    description: 'Read Permission',
  },
  {
    name: 'Create Permission',
    key: `${RESOURCE.PERMISSION}.${ACTION.CREATE}`,
    resource: RESOURCE.PERMISSION,
    action: ACTION.CREATE,
    description: 'Create Permission',
  },
  {
    name: 'Update Permission',
    key: `${RESOURCE.PERMISSION}.${ACTION.UPDATE}`,
    resource: RESOURCE.PERMISSION,
    action: ACTION.UPDATE,
    description: 'Update Permission',
  },
  {
    name: 'Delete Permission',
    key: `${RESOURCE.PERMISSION}.${ACTION.DELETE}`,
    resource: RESOURCE.PERMISSION,
    action: ACTION.DELETE,
    description: 'Delete Permission',
  },

  // Roles
  {
    name: 'View Role',
    key: `${RESOURCE.ROLE}.${ACTION.VIEW}`,
    resource: RESOURCE.ROLE,
    action: ACTION.VIEW,
    description: 'View Role',
  },
  {
    name: 'Read Role',
    key: `${RESOURCE.ROLE}.${ACTION.READ}`,
    resource: RESOURCE.ROLE,
    action: ACTION.READ,
    description: 'Read Role',
  },
  {
    name: 'Create Role',
    key: `${RESOURCE.ROLE}.${ACTION.CREATE}`,
    resource: RESOURCE.ROLE,
    action: ACTION.CREATE,
    description: 'Create Role',
  },
  {
    name: 'Update Role',
    key: `${RESOURCE.ROLE}.${ACTION.UPDATE}`,
    resource: RESOURCE.ROLE,
    action: ACTION.UPDATE,
    description: 'Update Role',
  },
  {
    name: 'Delete Role',
    key: `${RESOURCE.ROLE}.${ACTION.DELETE}`,
    resource: RESOURCE.ROLE,
    action: ACTION.DELETE,
    description: 'Delete Role',
  },

  // Users
  {
    name: 'View User',
    key: `${RESOURCE.USER}.${ACTION.VIEW}`,
    resource: RESOURCE.USER,
    action: ACTION.VIEW,
    description: 'View User',
  },
  {
    name: 'Read User',
    key: `${RESOURCE.USER}.${ACTION.READ}`,
    resource: RESOURCE.USER,
    action: ACTION.READ,
    description: 'Read User',
  },
  {
    name: 'Export User',
    key: `${RESOURCE.USER}.${ACTION.EXPORT}`,
    resource: RESOURCE.USER,
    action: ACTION.EXPORT,
    description: 'Export User',
  },
  {
    name: 'Create User',
    key: `${RESOURCE.USER}.${ACTION.CREATE}`,
    resource: RESOURCE.USER,
    action: ACTION.CREATE,
    description: 'Create User',
  },
  {
    name: 'Update User',
    key: `${RESOURCE.USER}.${ACTION.UPDATE}`,
    resource: RESOURCE.USER,
    action: ACTION.UPDATE,
    description: 'Update User',
  },
  {
    name: 'Delete User',
    key: `${RESOURCE.USER}.${ACTION.DELETE}`,
    resource: RESOURCE.USER,
    action: ACTION.DELETE,
    description: 'Delete User',
  },
];
