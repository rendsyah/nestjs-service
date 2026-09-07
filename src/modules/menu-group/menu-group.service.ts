import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Kysely, sql, SqlBool } from 'kysely';

import { UserClaims } from 'src/commons/decorators';
import { buildPaginationResponse, capitalizeWords, parsePagination } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import {
  CreateMenuGroupDto,
  DetailMenuGroupDto,
  DetailMenuGroupResponse,
  ListMenuGroupDto,
  ListMenuGroupResponse,
  MenuGroupOptionsResponse,
  UpdateMenuGroupDto,
} from './dto';

@Injectable()
export class MenuGroupService {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle get detail menu group
   * @param dto
   * @returns
   */
  async getDetail(dto: DetailMenuGroupDto): Promise<DetailMenuGroupResponse> {
    return await this.db
      .selectFrom('menu_groups')
      .select([
        'menu_groups.uuid as id',
        'menu_groups.name',
        'menu_groups.sort',
        'menu_groups.status',
        'menu_groups.created_at',
        'menu_groups.updated_at',
      ])
      .where('menu_groups.uuid', '=', dto.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Menu group not found'));
  }

  /**
   * Handle get options menu group
   * @returns
   */
  async getOptions(): Promise<MenuGroupOptionsResponse[]> {
    return await this.db
      .selectFrom('menu_groups')
      .select(['uuid as id', 'name'])
      .where('status', '=', 1)
      .orderBy('sort', 'asc')
      .execute();
  }

  /**
   * Handle get list menu group
   * @param dto
   * @returns
   */
  async getList(dto: ListMenuGroupDto): Promise<ListMenuGroupResponse> {
    const pagination = parsePagination(dto);
    const {
      limit,
      skip,
      orderBy = 'menu_groups.id',
      sort = 'desc',
      search,
      startDate,
      endDate,
    } = pagination;

    let baseQuery = this.db.selectFrom('menu_groups');

    if (search) {
      baseQuery = baseQuery.where('menu_groups.name', 'ilike', `${search}%`);
    }

    if (dto.status !== undefined) {
      baseQuery = baseQuery.where('menu_groups.status', '=', dto.status);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("menu_groups".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const countQuery = baseQuery.select(this.db.fn.countAll().as('count'));
    const itemsQuery = baseQuery
      .select([
        'menu_groups.uuid as id',
        'menu_groups.name',
        'menu_groups.sort',
        'menu_groups.status',
        sql<string>`
          CASE
            WHEN "menu_groups"."status" = 1 THEN 'Active'
            ELSE 'Inactive'
          END
        `.as('status_text'),
        'menu_groups.created_at',
        'menu_groups.updated_at',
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
   * Handle create menu group
   * @param dto
   * @param user
   */
  async create(dto: CreateMenuGroupDto, user: UserClaims): Promise<void> {
    const menuGroup = await this.db
      .selectFrom('menu_groups')
      .select('id')
      .where(sql<SqlBool>`LOWER(name) = LOWER(${dto.name})`)
      .executeTakeFirst();

    if (menuGroup) throw new BadRequestException('Menu group already exists');

    const formatName = capitalizeWords(dto.name);

    await this.db
      .insertInto('menu_groups')
      .values({
        name: formatName,
        sort: dto.sort,
        created_by: user.id,
      })
      .execute();
  }

  /**
   * Handle update menu group
   * @param param
   * @param dto
   * @param user
   */
  async update(
    param: DetailMenuGroupDto,
    dto: UpdateMenuGroupDto,
    user: UserClaims,
  ): Promise<void> {
    const menuGroup = await this.db
      .selectFrom('menu_groups')
      .select(['id', 'name'])
      .where('uuid', '=', param.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Menu group not found'));

    if (dto.name.toLowerCase() !== menuGroup.name.toLowerCase()) {
      const existMenuGroup = await this.db
        .selectFrom('menu_groups')
        .select('id')
        .where(sql<SqlBool>`LOWER(name) = LOWER(${dto.name})`)
        .executeTakeFirst();
      if (existMenuGroup) throw new BadRequestException('Menu group already exists');
    }

    const formatName = capitalizeWords(dto.name);

    await this.db
      .updateTable('menu_groups')
      .set({
        name: formatName,
        sort: dto.sort,
        status: dto.status,
        updated_by: user.id,
        updated_at: sql`now()`,
      })
      .where('uuid', '=', param.id)
      .execute();
  }
}
