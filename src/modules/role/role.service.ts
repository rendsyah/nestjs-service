import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Kysely, sql, SqlBool } from 'kysely';

import { CacheService } from 'src/commons/cache';
import { CACHE_STORE_KEY } from 'src/commons/constants';
import { UserClaims } from 'src/commons/decorators';
import { buildPaginationResponse, capitalizeWords, parsePagination } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import {
  CreateRoleDto,
  DetailRoleDto,
  DetailRoleResponse,
  ListRoleDto,
  ListRoleResponse,
  RoleOptionsResponse,
  UpdateRoleDto,
} from './dto';

@Injectable()
export class RoleService {
  constructor(
    private readonly cacheService: CacheService,

    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle get detail role
   * @param dto
   * @returns
   */
  async getDetail(dto: DetailRoleDto): Promise<DetailRoleResponse> {
    const role = await this.db
      .selectFrom('roles')
      .select(['id', 'uuid', 'name', 'description', 'status', 'created_at', 'updated_at'])
      .where('uuid', '=', dto.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Role not found'));

    const assignedPermissions = await this.db
      .selectFrom('role_permissions')
      .innerJoin('permissions', 'permissions.id', 'role_permissions.permission_id')
      .select('permissions.uuid')
      .where('role_permissions.role_id', '=', role.id)
      .execute();

    return {
      id: role.uuid,
      name: role.name,
      description: role.description,
      status: role.status,
      assigned_permissions: assignedPermissions.map((p) => p.uuid),
      created_at: role.created_at,
      updated_at: role.updated_at,
    };
  }

  /**
   * Handle get options role
   * @returns
   */
  async getOptions(): Promise<RoleOptionsResponse[]> {
    return await this.db
      .selectFrom('roles')
      .select(['uuid as id', 'name'])
      .where('status', '=', 1)
      .where('is_show', '=', true)
      .orderBy('id', 'asc')
      .execute();
  }

  /**
   * Handle get list role
   * @param dto
   * @returns
   */
  async getList(dto: ListRoleDto): Promise<ListRoleResponse> {
    const pagination = parsePagination(dto);
    const {
      limit,
      skip,
      orderBy = 'roles.id',
      sort = 'desc',
      search,
      startDate,
      endDate,
    } = pagination;

    let baseQuery = this.db.selectFrom('roles').where('is_show', '=', true);

    if (search) {
      baseQuery = baseQuery.where('roles.name', 'ilike', `${search}%`);
    }

    if (dto.status !== undefined) {
      baseQuery = baseQuery.where('roles.status', '=', dto.status);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("roles".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const countQuery = baseQuery.select(this.db.fn.countAll().as('count'));
    const itemsQuery = baseQuery
      .select([
        'roles.uuid as id',
        'roles.name',
        'roles.description',
        'roles.status',
        sql<string>`
          CASE
            WHEN "roles"."status" = 1 THEN 'Active'
            ELSE 'Inactive'
          END
        `.as('status_text'),
        'roles.created_at',
        'roles.updated_at',
      ])
      .orderBy(sql.ref(orderBy), sort)
      .offset(Number(skip))
      .limit(Number(limit));

    const [items, result] = await Promise.all([
      itemsQuery.execute(),
      countQuery.executeTakeFirst(),
    ]);

    return buildPaginationResponse(items, pagination, Number(result?.count || 0));
  }

  /**
   * Handle create role
   * @param dto
   * @param user
   */
  async create(dto: CreateRoleDto, user: UserClaims): Promise<void> {
    const role = await this.db
      .selectFrom('roles')
      .select('id')
      .where(sql<SqlBool>`LOWER(name) = LOWER(${dto.name})`)
      .executeTakeFirst();

    if (role) throw new BadRequestException('Role already exists');

    const formatName = capitalizeWords(dto.name);

    await this.db.transaction().execute(async (trx) => {
      const insertRole = await trx
        .insertInto('roles')
        .values({
          name: formatName,
          description: dto.description,
          created_by: user.id,
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      const newRole = insertRole.id;

      if (dto.permissions.length > 0) {
        await trx
          .insertInto('role_permissions')
          .columns(['role_id', 'permission_id'])
          .expression((eb) =>
            eb
              .selectFrom('permissions')
              .select([eb.val(newRole).as('role_id'), 'id as permission_id'])
              .where('uuid', 'in', dto.permissions),
          )
          .execute();
      }
    });
  }

  /**
   * Handle update role
   * @param param
   * @param dto
   * @param user
   */
  async update(param: DetailRoleDto, dto: UpdateRoleDto, user: UserClaims): Promise<void> {
    const role = await this.db
      .selectFrom('roles')
      .select(['id', 'name', 'description', 'status'])
      .where('uuid', '=', param.id)
      .executeTakeFirstOrThrow(() => new BadRequestException('Role not found'));

    if (dto.name.toLowerCase() !== role.name.toLowerCase()) {
      const existRole = await this.db
        .selectFrom('roles')
        .select('id')
        .where(sql<SqlBool>`LOWER(name) = LOWER(${dto.name})`)
        .executeTakeFirst();
      if (existRole) throw new BadRequestException('Role already exists');
    }

    const formatName = capitalizeWords(dto.name);

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('roles')
        .set({
          name: formatName,
          description: dto.description,
          status: dto.status,
          updated_by: user.id,
          updated_at: sql`now()`,
        })
        .where('uuid', '=', param.id)
        .execute();

      await trx.deleteFrom('role_permissions').where('role_id', '=', role.id).execute();

      await this.cacheService.del(CACHE_STORE_KEY.RBAC_ROLE_PERMISSIONS(role.name));

      if (dto.permissions.length > 0) {
        await trx
          .insertInto('role_permissions')
          .columns(['role_id', 'permission_id'])
          .expression((eb) =>
            eb
              .selectFrom('permissions')
              .select([eb.val(role.id).as('role_id'), 'id as permission_id'])
              .where('uuid', 'in', dto.permissions),
          )
          .execute();
      }
    });
  }
}
