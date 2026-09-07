export type MenuConfig = {
  name: string;
  description: string;
  menu_group?: string;
  permission_key?: string;
  path?: string | null;
  icon?: string | null;
  sort: number;
  children?: MenuConfig[];
};

export const MENUS_DATA: MenuConfig[] = [
  // General
  {
    name: 'Dashboard',
    description: 'Dashboard Monitoring',
    menu_group: 'General',
    permission_key: 'dashboard.view',
    path: '/dashboard',
    icon: 'Dashboard',
    sort: 1,
  },
  {
    name: 'Users',
    description: 'Users Management',
    menu_group: 'General',
    permission_key: 'user.view',
    path: '/users',
    icon: 'User',
    sort: 2,
  },
  {
    name: 'Roles',
    description: 'Roles Management',
    menu_group: 'General',
    permission_key: 'role.view',
    path: '/roles',
    icon: 'Role',
    sort: 3,
  },

  // System Configuration
  {
    name: 'Menu Groups',
    description: 'Menu Groups Management',
    menu_group: 'System Configuration',
    permission_key: 'menu-group.view',
    path: '/menu-groups',
    icon: 'menu_group',
    sort: 4,
  },
  {
    name: 'Menus',
    description: 'Menus Management',
    menu_group: 'System Configuration',
    permission_key: 'menu.view',
    path: '/menus',
    icon: 'Menu',
    sort: 5,
  },
  {
    name: 'Permissions',
    description: 'Permissions Management',
    menu_group: 'System Configuration',
    permission_key: 'permission.view',
    path: '/permissions',
    icon: 'Permission',
    sort: 6,
  },

  // Settings
  {
    name: 'Account',
    description: 'Account Settings',
    menu_group: 'Settings',
    icon: 'Account',
    path: '/account',
    sort: 7,
  },
  {
    name: 'Change Password',
    description: 'Change Password',
    menu_group: 'Settings',
    icon: 'Lock',
    path: '/change-password',
    sort: 8,
  },
  {
    name: 'Help & Support',
    description: 'Help & Support',
    menu_group: 'Settings',
    icon: 'Help',
    path: '/help',
    sort: 9,
  },
];
