import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Kysely, sql, SqlBool } from 'kysely';

import { CacheService } from 'src/commons/cache';
import { CACHE_STORE_KEY } from 'src/commons/constants';
import { UserClaims } from 'src/commons/decorators';
import { buildPaginationResponse, capitalizeWords, parsePagination } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import {
  CreatePermissionDto,
  DetailPermissionDto,
  DetailPermissionResponse,
  GroupPermissionResponse,
  ListPermissionDto,
  ListPermissionResponse,
  PermissionResponse,
} from './dto';
import { PERMISSION_CONSTANTS } from './permission.constant';

@Injectable()
export class PermissionService {
  constructor(
    private readonly cacheService: CacheService,
    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle authorize access based on resource, action, and user roles
   * @param resource
   * @param action
   * @param roles
   * @returns
   */
  async authorize(resource: string, action: string, roles: string[]): Promise<boolean> {
    if (!roles.length) return false;

    const results = await Promise.all(
      roles.map((role) =>
        this.cacheService.getOrSet<string[]>(
          CACHE_STORE_KEY.RBAC_ROLE_PERMISSIONS(role),
          async () => {
            const permissions = await this.db
              .selectFrom('roles')
              .innerJoin('role_permissions', 'role_permissions.role_id', 'roles.id')
              .innerJoin('permissions', 'permissions.id', 'role_permissions.permission_id')
              .select('permissions.key')
              .where('roles.name', '=', role)
              .execute();

            return permissions.map((p) => p.key);
          },
          PERMISSION_CONSTANTS.CACHE_TTL_MS,
        ),
      ),
    );

    return results.some((permKeys) => permKeys.includes(`${resource}.${action}`));
  }

  /**
   * Handle get user permission keys
   * @param user
   * @returns
   */
  async getUserKeys(user: UserClaims): Promise<string[]> {
    const permissions = await this.db
      .selectFrom('permissions')
      .innerJoin('role_permissions', 'role_permissions.permission_id', 'permissions.id')
      .innerJoin('roles', 'roles.id', 'role_permissions.role_id')
      .innerJoin('user_roles', 'user_roles.role_id', 'roles.id')
      .innerJoin('users', 'users.id', 'user_roles.user_id')
      .select(['permissions.id', 'permissions.key'])
      .distinct()
      .where('users.id', '=', user.id)
      .orderBy('permissions.id', 'asc')
      .execute();

    if (permissions.length === 0) {
      throw new ForbiddenException('Forbidden resources');
    }

    return permissions.map((p) => p.key);
  }

  /**
   * Handle get detail permission
   * @param dto
   * @returns
   */
  async getDetail(dto: DetailPermissionDto): Promise<DetailPermissionResponse> {
    return await this.db
      .selectFrom('permissions')
      .select([
        'permissions.uuid as id',
        'permissions.name',
        'permissions.key',
        'permissions.resource',
        'permissions.action',
        'permissions.description',
        'permissions.created_at',
        'permissions.updated_at',
      ])
      .where('permissions.uuid', '=', dto.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Permission not found'));
  }

  /**
   * Handle get group permissions
   * @returns
   */
  async getGroup(): Promise<GroupPermissionResponse[]> {
    const permissions = await this.db
      .selectFrom('permissions')
      .select(['uuid as id', 'key', 'resource', 'action'])
      .orderBy('resource', 'asc')
      .orderBy('action', 'asc')
      .execute();

    const grouped = new Map<string, GroupPermissionResponse>();

    for (const perm of permissions) {
      if (!grouped.has(perm.resource)) {
        grouped.set(perm.resource, { resource: perm.resource, items: [] });
      }

      grouped.get(perm.resource)!.items.push({
        uuid: perm.id,
        key: perm.key,
        action: perm.action,
      });
    }

    return Array.from(grouped.values());
  }

  /**
   * Handle get list permission
   * @param dto
   * @returns
   */
  async getList(dto: ListPermissionDto): Promise<ListPermissionResponse> {
    const pagination = parsePagination(dto);
    const {
      limit,
      skip,
      orderBy = 'permissions.id',
      sort = 'desc',
      search,
      startDate,
      endDate,
    } = pagination;

    let baseQuery = this.db.selectFrom('permissions');

    if (search) {
      baseQuery = baseQuery.where('permissions.name', 'ilike', `${search}%`);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("permissions".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const countQuery = baseQuery.select(this.db.fn.countAll().as('count'));
    const itemsQuery = baseQuery
      .select([
        'permissions.uuid as id',
        'permissions.name',
        'permissions.resource',
        'permissions.action',
        'permissions.description',
        'permissions.created_at',
        'permissions.updated_at',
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
   * Handle get all permissions
   * @returns
   */
  async getAll(): Promise<PermissionResponse[]> {
    return await this.db
      .selectFrom('permissions')
      .select(['uuid as id', 'name', 'key', 'resource', 'action'])
      .orderBy('resource', 'asc')
      .orderBy('action', 'asc')
      .execute();
  }

  /**
   * Handle create permission
   * @param dto
   * @param user
   */
  async create(dto: CreatePermissionDto, user: UserClaims): Promise<void> {
    const permission = await this.db
      .selectFrom('permissions')
      .select('id')
      .where(({ or, eb }) =>
        or([
          eb(sql`LOWER(name)`, '=', sql`LOWER(${dto.name})`),
          eb(sql`LOWER(key)`, '=', sql`LOWER(${dto.key})`),
        ]),
      )
      .executeTakeFirst();

    if (permission) {
      throw new BadRequestException('Permission already exists');
    }

    const formatName = capitalizeWords(dto.name);

    await this.db
      .insertInto('permissions')
      .values({
        name: formatName,
        key: dto.key,
        resource: dto.resource,
        action: dto.action,
        description: dto.description,
        created_by: user.id,
      })
      .executeTakeFirstOrThrow();
  }
}
