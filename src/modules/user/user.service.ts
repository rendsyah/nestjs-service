import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import dayjs from 'dayjs';
import { Response } from 'express';
import { Kysely, sql, SqlBool } from 'kysely';
import { Pool, PoolClient } from 'pg';

import { UserClaims } from 'src/commons/decorators';
import {
  buildPaginationResponse,
  capitalizeWords,
  hashPassword,
  normalizePhone,
  parsePagination,
  streamCsv,
  verifyPassword,
} from 'src/commons/utils';
import { DB, DB_CONNECTION, PG_POOL } from 'src/datasources/databases';

import { MenuService } from '../menu/menu.service';
import { PermissionService } from '../permission/permission.service';
import { UploadService } from '../upload/upload.service';
import {
  ChangePasswordUserDto,
  CreateUserDto,
  DetailUserDto,
  DetailUserResponse,
  ExportUserDto,
  ListUserDto,
  ListUserResponse,
  ResourceUserResponse,
  UpdateAccountUserDto,
  UpdateUserDto,
  UserItem,
  UserResponse,
} from './dto';

@Injectable()
export class UserService {
  constructor(
    private readonly menusService: MenuService,
    private readonly permissionService: PermissionService,
    private readonly uploadService: UploadService,

    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,

    @Inject(PG_POOL)
    private readonly pool: Pool,
  ) {}

  /**
   * Handle get user profile
   * @param user
   * @returns
   */
  async getProfile(user: UserClaims): Promise<UserResponse> {
    return await this.db
      .selectFrom('users')
      .innerJoin('user_roles', 'user_roles.user_id', 'users.id')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .select([
        'users.uuid as id',
        sql<string[]>`json_agg(roles.name ORDER BY roles.id ASC)`.as('roles'),
        'users.name',
        'users.email',
        'users.phone',
        'users.image',
        'users.last_login_at',
        'users.created_at',
        'users.updated_at',
      ])
      .where('users.id', '=', user.id)
      .groupBy('users.id')
      .executeTakeFirstOrThrow(() => new NotFoundException('User not found'));
  }

  /**
   * Handle get resource user
   * @param user
   * @returns
   */
  async getResource(user: UserClaims): Promise<ResourceUserResponse> {
    const [userProfile, menus, permissions] = await Promise.all([
      this.getProfile(user),
      this.menusService.getUserTree(user),
      this.permissionService.getUserKeys(user),
    ]);

    return {
      user: userProfile,
      menus,
      permissions,
    };
  }

  /**
   * Handle get detail user
   * @param dto
   * @returns
   */
  async getDetail(dto: DetailUserDto): Promise<DetailUserResponse> {
    return await this.db
      .selectFrom('users')
      .innerJoin('user_roles', 'user_roles.user_id', 'users.id')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .select([
        'users.uuid as id',
        sql<string[]>`json_agg(roles.uuid)`.as('roles'),
        'users.username',
        'users.name',
        'users.email',
        'users.phone',
        'users.status',
        'users.last_login_at',
        'users.created_at',
        'users.updated_at',
      ])
      .where('users.uuid', '=', dto.id)
      .groupBy('users.id')
      .executeTakeFirstOrThrow(() => new NotFoundException('User not found'));
  }

  /**
   * Handle get list user
   * @param dto
   * @returns
   */
  async getList(dto: ListUserDto): Promise<ListUserResponse> {
    const pagination = parsePagination(dto);
    const {
      limit,
      skip,
      orderBy = 'users.id',
      sort = 'desc',
      search,
      startDate,
      endDate,
    } = pagination;

    let baseQuery = this.db
      .selectFrom('users')
      .innerJoin('user_roles', 'user_roles.user_id', 'users.id')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .where('roles.is_show', '=', true);

    if (search) {
      baseQuery = baseQuery.where(({ or, eb }) =>
        or([
          eb('users.name', 'ilike', `${search}%`),
          eb('users.email', 'ilike', `${search}%`),
          eb('users.phone', 'ilike', `${search}%`),
        ]),
      );
    }

    if (dto.status !== undefined) {
      baseQuery = baseQuery.where('users.status', '=', dto.status);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("users".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const countQuery = this.db
      .selectFrom(baseQuery.select('users.id').distinctOn('users.id').as('subquery'))
      .select(this.db.fn.countAll<string>().as('count'));

    const itemsQuery = baseQuery
      .select([
        'users.uuid as id',
        sql<string[]>`json_agg(roles.name)`.as('roles'),
        'users.name',
        'users.email',
        'users.phone',
        'users.status',
        sql<string>`
          CASE
            WHEN "users"."status" = 1 THEN 'Active'
            ELSE 'Inactive'
          END
        `.as('status_text'),
        'users.last_login_at',
        'users.created_at',
        'users.updated_at',
      ])
      .groupBy('users.id')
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
   * Handle get export user
   * @param dto
   * @param res
   */
  async getExport(dto: ExportUserDto, res: Response): Promise<void> {
    const { orderBy = 'users.id', sort = 'desc', search, startDate, endDate } = dto;

    let baseQuery = this.db
      .selectFrom('users')
      .innerJoin('user_roles', 'user_roles.user_id', 'users.id')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .where('roles.is_show', '=', true);

    if (search) {
      baseQuery = baseQuery.where(({ or, eb }) =>
        or([
          eb('users.name', 'ilike', `${search}%`),
          eb('users.email', 'ilike', `${search}%`),
          eb('users.phone', 'ilike', `${search}%`),
        ]),
      );
    }

    if (dto.status !== undefined) {
      baseQuery = baseQuery.where('users.status', '=', dto.status);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("users".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const itemsQuery = baseQuery
      .select([
        'users.uuid as id',
        sql<string[]>`json_agg(roles.name)`.as('roles'),
        'users.name',
        'users.email',
        'users.phone',
        'users.status',
        sql<string>`
          CASE
            WHEN "users"."status" = 1 THEN 'Active'
            ELSE 'Inactive'
          END
        `.as('status_text'),
        'users.last_login_at',
        'users.created_at',
        'users.updated_at',
      ])
      .groupBy('users.id')
      .orderBy(sql.ref(orderBy), sort)
      .compile();

    let client: PoolClient | null = null;

    try {
      client = await this.pool.connect();
      await streamCsv({
        res,
        client,
        query: itemsQuery,
        batchSize: 1000,
        filename: 'users.csv',
        transform: (row: UserItem) => ({
          USER_ID: row.id,
          NAME: row.name,
          EMAIL: row.email,
          PHONE: row.phone,
          STATUS: row.status_text,
          ROLES: row.roles.join(', '),
          LAST_LOGIN_AT: dayjs(row.last_login_at).format('DD/MM/YYYY HH:mm:ss'),
          CREATED_AT: dayjs(row.created_at).format('DD/MM/YYYY'),
        }),
      });
    } finally {
      client?.release();
    }
  }

  /**
   * Handle create user
   * @param dto
   * @param user
   */
  async create(dto: CreateUserDto, user: UserClaims): Promise<void> {
    const existingUser = await this.db
      .selectFrom('users')
      .select(['id', 'username', 'email'])
      .where((eb) => eb.or([eb('email', '=', dto.email), eb('username', '=', dto.username)]))
      .executeTakeFirst();

    if (existingUser?.username === dto.username) {
      throw new BadRequestException('Username already exists');
    }

    if (existingUser?.email === dto.email) {
      throw new BadRequestException('Email already exists');
    }

    const formatName = capitalizeWords(dto.name);
    const formatPass = await hashPassword(dto.password);
    const formatPhone = normalizePhone(dto.phone, '62');

    await this.db.transaction().execute(async (trx) => {
      const insertUser = await trx
        .insertInto('users')
        .values({
          username: dto.username,
          password: formatPass,
          name: formatName,
          email: dto.email,
          phone: formatPhone,
          created_by: user.id,
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      const newUser = insertUser.id;

      await trx
        .insertInto('user_roles')
        .columns(['user_id', 'role_id'])
        .expression((eb) =>
          eb
            .selectFrom('roles')
            .select([eb.val(newUser).as('user_id'), 'id as role_id'])
            .where('uuid', 'in', dto.roles),
        )
        .execute();
    });
  }

  /**
   * Handle update account user
   * @param dto
   * @param user
   */
  async updateAccount(dto: UpdateAccountUserDto, user: UserClaims): Promise<void> {
    const currentUser = await this.db
      .selectFrom('users')
      .select(['id', 'name', 'email', 'phone', 'image'])
      .where('id', '=', user.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('User not found'));

    const existingEmail = await this.db
      .selectFrom('users')
      .select(['id', 'email'])
      .where((eb) => eb.and([eb('id', '!=', currentUser.id), eb.or([eb('email', '=', dto.email)])]))
      .executeTakeFirst();

    if (existingEmail?.email === dto.email) {
      throw new BadRequestException('Email already exists');
    }

    const formatName = dto.name.trim();
    const formatPhone = normalizePhone(dto.phone, '62');

    const oldImage = currentUser.image;
    const newImage = dto.image;
    const isUpdateImage = newImage && newImage !== oldImage;

    await this.db
      .updateTable('users')
      .set({
        name: formatName,
        email: dto.email,
        phone: formatPhone,
        image: isUpdateImage ? newImage : oldImage,
        updated_by: user.id,
        updated_at: sql`now()`,
      })
      .where('id', '=', currentUser.id)
      .execute();

    if (isUpdateImage) {
      await this.uploadService.process({
        filename: dto.image,
        old_filename: oldImage,
      });
    }
  }

  /**
   * Handle update user
   * @param param
   * @param dto
   * @param user
   */
  async update(param: DetailUserDto, dto: UpdateUserDto, user: UserClaims): Promise<void> {
    const currentUser = await this.db
      .selectFrom('users')
      .select(['id', 'username', 'name', 'email', 'phone', 'status'])
      .where('uuid', '=', param.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('User not found'));

    const existingUser = await this.db
      .selectFrom('users')
      .select(['id', 'username', 'email'])
      .where((eb) =>
        eb.and([
          eb('id', '!=', currentUser.id),
          eb.or([eb('username', '=', dto.username), eb('email', '=', dto.email)]),
        ]),
      )
      .executeTakeFirst();

    if (existingUser?.username === dto.username) {
      throw new BadRequestException('Username already exists');
    }

    if (existingUser?.email === dto.email) {
      throw new BadRequestException('Email already exists');
    }

    const formatName = capitalizeWords(dto.name);
    const formatPhone = normalizePhone(dto.phone, '62');

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('users')
        .set({
          username: dto.username,
          name: formatName,
          email: dto.email,
          phone: formatPhone,
          status: dto.status,
          updated_by: user.id,
          updated_at: sql`now()`,
        })
        .where('id', '=', currentUser.id)
        .execute();

      await trx.deleteFrom('user_roles').where('user_id', '=', currentUser.id).execute();

      await trx
        .insertInto('user_roles')
        .columns(['user_id', 'role_id'])
        .expression((eb) =>
          eb
            .selectFrom('roles')
            .select([eb.val(currentUser.id).as('user_id'), 'id as role_id'])
            .where('uuid', 'in', dto.roles),
        )
        .execute();
    });
  }

  /**
   * Handle change password user
   * @param dto
   * @param user
   */
  async changePassword(dto: ChangePasswordUserDto, user: UserClaims): Promise<void> {
    const currentUser = await this.db
      .selectFrom('users')
      .select(['id', 'password'])
      .where('id', '=', user.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('User not found'));

    const isMatch = await verifyPassword(currentUser.password, dto.old_password);

    if (!isMatch) throw new BadRequestException('Old password does not match');

    const formatPass = await hashPassword(dto.new_password);

    await this.db
      .updateTable('users')
      .set({
        password: formatPass,
        updated_by: user.id,
        updated_at: sql`now()`,
      })
      .where('id', '=', currentUser.id)
      .execute();
  }
}
