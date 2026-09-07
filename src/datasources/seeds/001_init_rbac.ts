import argon2 from '@node-rs/argon2';
import { Kysely } from 'kysely';

import { DB } from 'src/datasources/databases';

import { MENUS_DATA, MenuConfig } from './data/menus';
import { PERMISSIONS_DATA } from './data/permissions';

export async function seed(db: Kysely<DB>): Promise<void> {
  const getUser = await db.selectFrom('users').selectAll().limit(1).executeTakeFirst();

  if (getUser) return;

  await db.transaction().execute(async (trx) => {
    // ROLES
    const adminRole = await trx
      .insertInto('roles')
      .values({
        name: 'Super Administrator',
        description: 'Full system access',
        is_show: false,
      })
      .returning('id')
      .executeTakeFirstOrThrow();

    // USERS
    const password = await argon2.hash('12345678');

    const adminUser = await trx
      .insertInto('users')
      .values({
        username: 'admin',
        password,
        name: 'Admin',
        email: 'admin@gmail.com',
        phone: '628123456789',
      })
      .returning('id')
      .executeTakeFirstOrThrow();

    // USER ROLES
    await trx
      .insertInto('user_roles')
      .values({
        user_id: adminUser.id,
        role_id: adminRole.id,
      })
      .execute();

    // CHECK PERMISSIONS AND MENUS
    if (PERMISSIONS_DATA.length === 0 || MENUS_DATA.length === 0) return;

    // PERMISSIONS
    const permissions = await trx
      .insertInto('permissions')
      .values(PERMISSIONS_DATA)
      .returning(['id', 'key'])
      .execute();

    const permissionMap = Object.fromEntries(permissions.map((p) => [p.key, p.id]));

    // MENU GROUPS
    const groupNames = [
      ...new Set(MENUS_DATA.filter((m) => m.menu_group).map((m) => m.menu_group!)),
    ];

    const menuGroups = await trx
      .insertInto('menu_groups')
      .values(groupNames.map((name) => ({ name, sort: 1 })))
      .returning(['id', 'name'])
      .execute();

    const groupMap = Object.fromEntries(menuGroups.map((g) => [g.name, g.id]));

    // HELPER FOR MENUS
    const allMenuIdsForRole: number[] = [];

    const insertMenuRecursively = async (
      menuList: MenuConfig[],
      parentId: number | null = null,
      level: number = 1,
    ) => {
      for (const menu of menuList) {
        const insertedMenu = await trx
          .insertInto('menus')
          .values({
            menu_group_id: menu.menu_group ? groupMap[menu.menu_group] : null,
            permission_id: menu.permission_key ? permissionMap[menu.permission_key] : null,
            name: menu.name,
            description: menu.description,
            path: menu.path || null,
            icon: menu.icon || null,
            level,
            parent_id: parentId,
            sort: menu.sort,
          })
          .returning('id')
          .executeTakeFirstOrThrow();

        allMenuIdsForRole.push(insertedMenu.id);

        if (menu.children && menu.children.length > 0) {
          await insertMenuRecursively(menu.children, insertedMenu.id, level + 1);
        }
      }
    };

    // EXECUTE MENU SEEDING
    await insertMenuRecursively(MENUS_DATA);

    // ROLE PERMISSIONS
    await trx
      .insertInto('role_permissions')
      .values(permissions.map((p) => ({ role_id: adminRole.id, permission_id: p.id })))
      .execute();
  });
}
