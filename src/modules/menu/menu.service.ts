import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Kysely, sql } from 'kysely';

import { UserClaims } from 'src/commons/decorators';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import {
  DetailMenuDto,
  MenuGroupResponse,
  MenuOptionsResponse,
  MenuResponse,
  UpdateMenuDto,
} from './dto';

@Injectable()
export class MenuService {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle get user menu tree
   * @param user
   * @returns
   */
  async getUserTree(user: UserClaims): Promise<MenuGroupResponse[]> {
    const menus = await this.db
      .withRecursive('menu_tree', (db) =>
        db
          .selectFrom('menus')
          .leftJoin('role_permissions', 'role_permissions.permission_id', 'menus.permission_id')
          .leftJoin('user_roles', (join) =>
            join
              .onRef('user_roles.role_id', '=', 'role_permissions.role_id')
              .on('user_roles.user_id', '=', user.id),
          )
          .select(['menus.id', 'menus.parent_id'])
          .where((eb) =>
            eb.and([
              eb('menus.status', '=', 1),
              eb.or([
                eb('menus.permission_id', 'is', null),
                eb('user_roles.user_id', 'is not', null),
              ]),
            ]),
          )
          .union((eb) =>
            eb
              .selectFrom('menus as parent')
              .innerJoin('menu_tree as child', 'child.parent_id', 'parent.id')
              .select(['parent.id', 'parent.parent_id']),
          ),
      )
      .selectFrom('menu_tree')
      .innerJoin('menus', 'menus.id', 'menu_tree.id')
      .leftJoin('menu_groups', 'menu_groups.id', 'menus.menu_group_id')
      .leftJoin('menus as parent', 'parent.id', 'menus.parent_id')
      .select([
        'menus.id',
        'menus.uuid',
        'menu_groups.uuid as menu_group_id',
        'menu_groups.name as group_name',
        'menus.name',
        'menus.description',
        'menus.path',
        'menus.icon',
        'menus.level',
        'parent.id as parent_id',
        'parent.uuid as parent_uuid',
        'menus.sort',
        'menu_groups.sort as group_sort',
        'menus.meta',
      ])
      .distinct()
      .orderBy('menu_groups.sort', 'asc')
      .orderBy('menus.level', 'asc')
      .orderBy('menus.sort', 'asc')
      .execute();

    if (menus.length === 0) {
      throw new ForbiddenException('Forbidden resources');
    }

    const groupMap = new Map<string, MenuGroupResponse>();
    const menuMap = new Map<number, MenuResponse>();

    for (const menu of menus) {
      menuMap.set(menu.id, {
        id: menu.uuid,
        menu_group_id: menu.menu_group_id,
        name: menu.name,
        description: menu.description,
        path: menu.path,
        icon: menu.icon,
        level: menu.level,
        parent_id: menu.parent_uuid,
        meta: menu.meta,
        sort: menu.sort,
        child: [],
      });
    }

    for (const menu of menus) {
      const data = menuMap.get(menu.id)!;
      const groupName = menu.group_name ?? '';

      if (menu.parent_id) {
        const parent = menuMap.get(menu.parent_id);

        if (parent) {
          parent.child.push(data);
        }

        continue;
      }

      if (!groupMap.has(groupName)) {
        groupMap.set(groupName, {
          group: groupName,
          items: [],
        });
      }

      groupMap.get(groupName)!.items.push(data);
    }

    return Array.from(groupMap.values()).filter((group) => group.items.length > 0);
  }

  /**
   * Handle get all menus
   * @returns
   */
  async getAll(): Promise<MenuResponse[]> {
    const menus = await this.db
      .selectFrom('menus')
      .leftJoin('menu_groups', 'menu_groups.id', 'menus.menu_group_id')
      .leftJoin('menus as parent', 'parent.id', 'menus.parent_id')
      .select([
        'menus.id',
        'menus.uuid',
        'menu_groups.uuid as menu_group_id',
        'menus.name',
        'menus.description',
        'menus.path',
        'menus.icon',
        'menus.level',
        'parent.id as parent_id',
        'parent.uuid as parent_uuid',
        'menus.sort',
        'menus.meta',
      ])
      .orderBy('menus.level', 'asc')
      .orderBy('menus.sort', 'asc')
      .execute();

    const result: MenuResponse[] = [];
    const resultMap = new Map<number, MenuResponse>();

    for (const menu of menus) {
      if (resultMap.has(menu.id)) continue;

      const data: MenuResponse = {
        id: menu.uuid,
        menu_group_id: menu.menu_group_id,
        name: menu.name,
        description: menu.description,
        path: menu.path,
        icon: menu.icon,
        level: menu.level,
        parent_id: menu.parent_uuid,
        meta: menu.meta,
        sort: menu.sort,
        child: [],
      };

      resultMap.set(menu.id, data);

      if (!menu.parent_id) {
        result.push(data);
      } else {
        const parent = resultMap.get(menu.parent_id);
        if (parent) {
          parent.child.push(data);
        }
      }
    }

    return result;
  }

  /**
   * Handle get options menu
   * @returns
   */
  async getOptions(): Promise<MenuOptionsResponse[]> {
    return await this.db
      .selectFrom('menus as m')
      .leftJoin('menus as p', 'p.id', 'm.parent_id')
      .select(['m.uuid as id', 'm.name', 'm.level', 'p.uuid as parent_id'])
      .where('m.status', '=', 1)
      .orderBy('m.level', 'asc')
      .orderBy('m.sort', 'asc')
      .execute();
  }

  /**
   * Handle update menu
   * @param param
   * @param dto
   * @param user
   */
  async update(param: DetailMenuDto, dto: UpdateMenuDto, user: UserClaims): Promise<void> {
    const { id: uuid } = param;
    const { menu_group_id, name, description, sort, parent_id } = dto;

    const menu = await this.db
      .selectFrom('menus')
      .leftJoin('menus as parent', 'parent.id', 'menus.parent_id')
      .select([
        'menus.id',
        'menus.name',
        'menus.description',
        'menus.sort',
        'menus.parent_id',
        'parent.uuid as parent_uuid',
        'menus.level',
      ])
      .where('menus.uuid', '=', uuid)
      .executeTakeFirstOrThrow(() => new NotFoundException('Menu not found'));

    let menuGroupId: number | null = null;
    let parentId: number | null = null;
    let level = 1;

    if (menu_group_id) {
      const group = await this.db
        .selectFrom('menu_groups')
        .select('id')
        .where('uuid', '=', menu_group_id)
        .executeTakeFirstOrThrow(() => new NotFoundException('Group not found'));

      menuGroupId = group.id;
    }

    if (parent_id) {
      const parent = await this.db
        .selectFrom('menus')
        .select(['id', 'level'])
        .where('uuid', '=', parent_id)
        .executeTakeFirstOrThrow(() => new NotFoundException('Parent not found'));

      parentId = parent.id;
      level = parent.level + 1;
    }

    await this.db
      .updateTable('menus')
      .set({
        menu_group_id: menuGroupId,
        name,
        description,
        sort,
        parent_id: parentId,
        level,
        updated_at: sql`now()`,
        updated_by: user.id,
      })
      .where('id', '=', menu.id)
      .execute();
  }
}
