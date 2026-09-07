import { Kysely, sql } from 'kysely';

import { DB } from 'src/datasources/databases';

export async function up(db: Kysely<DB>): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`.execute(db);
  await sql`CREATE TYPE user_device_platform AS ENUM ('web', 'mobile')`.execute(db);
  await sql`CREATE TYPE otp_type AS ENUM ('registration', 'forgot_password', 'two_factor')`.execute(
    db,
  );

  // ──────────────────────────────────────────────
  // USERS
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('users')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('username', 'varchar(25)', (col) => col.unique().notNull())
    .addColumn('password', 'varchar(100)', (col) => col.notNull())
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('email', 'varchar(150)', (col) => col.unique().notNull())
    .addColumn('phone', 'varchar(25)', (col) => col.notNull())
    .addColumn('image', 'varchar(100)')
    .addColumn('status', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('last_login_at', 'timestamp')
    .addColumn('created_by', 'integer', (col) => col.references('users.id'))
    .addColumn('updated_by', 'integer', (col) => col.references('users.id'))
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_users_created_by').on('users').column('created_by').execute();

  // ──────────────────────────────────────────────
  // OTP
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('otp')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('user_id', 'integer', (col) => col.references('users.id'))
    .addColumn('email', 'varchar(150)', (col) => col.notNull())
    .addColumn('type', sql`otp_type`, (col) => col.notNull())
    .addColumn('otp_hash', 'varchar(100)', (col) => col.notNull())
    .addColumn('attempt_count', 'smallint', (col) => col.defaultTo(0).notNull())
    .addColumn('max_attempts', 'smallint', (col) => col.defaultTo(5).notNull())
    .addColumn('status', 'smallint', (col) => col.defaultTo(0).notNull())
    .addColumn('expires_at', 'timestamp', (col) => col.notNull())
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_otp_user_id').on('otp').column('user_id').execute();

  // ──────────────────────────────────────────────
  // ROLES
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('roles')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('status', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('is_show', 'boolean', (col) => col.defaultTo(true).notNull())
    .addColumn('is_system', 'boolean', (col) => col.defaultTo(false).notNull())
    .addColumn('created_by', 'integer', (col) => col.references('users.id'))
    .addColumn('updated_by', 'integer', (col) => col.references('users.id'))
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_roles_created_by').on('roles').column('created_by').execute();
  await db.schema.createIndex('idx_roles_name').on('roles').column('name').execute();

  // ──────────────────────────────────────────────
  // PERMISSIONS
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('permissions')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('name', 'varchar(150)', (col) => col.notNull())
    .addColumn('key', 'varchar(150)', (col) => col.unique().notNull())
    .addColumn('resource', 'varchar(50)', (col) => col.notNull())
    .addColumn('action', 'varchar(20)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('created_by', 'integer', (col) => col.references('users.id'))
    .addColumn('updated_by', 'integer', (col) => col.references('users.id'))
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema
    .createIndex('idx_permissions_created_by')
    .on('permissions')
    .column('created_by')
    .execute();

  await db.schema
    .createIndex('idx_permissions_resource_action')
    .on('permissions')
    .columns(['resource', 'action'])
    .execute();

  // ──────────────────────────────────────────────
  // MENU GROUPS
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('menu_groups')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('sort', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('status', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('created_by', 'integer', (col) => col.references('users.id'))
    .addColumn('updated_by', 'integer', (col) => col.references('users.id'))
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema
    .createIndex('idx_menu_groups_created_by')
    .on('menu_groups')
    .column('created_by')
    .execute();

  // ──────────────────────────────────────────────
  // MENUS
  // ──────────────────────────────────────────────
  await db.schema
    .createTable('menus')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('menu_group_id', 'integer', (col) => col.references('menu_groups.id'))
    .addColumn('permission_id', 'integer', (col) => col.references('permissions.id'))
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('path', 'varchar(255)')
    .addColumn('icon', 'varchar(100)')
    .addColumn('level', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('parent_id', 'integer', (col) => col.references('menus.id'))
    .addColumn('meta', 'jsonb')
    .addColumn('sort', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('status', 'smallint', (col) => col.defaultTo(1).notNull())
    .addColumn('created_by', 'integer', (col) => col.references('users.id'))
    .addColumn('updated_by', 'integer', (col) => col.references('users.id'))
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema
    .createIndex('idx_menus_menu_group_id')
    .on('menus')
    .column('menu_group_id')
    .execute();

  await db.schema
    .createIndex('idx_menus_permission_id')
    .on('menus')
    .column('permission_id')
    .execute();

  await db.schema.createIndex('idx_menus_parent_id').on('menus').column('parent_id').execute();
  await db.schema.createIndex('idx_menus_created_by').on('menus').column('created_by').execute();

  // ──────────────────────────────────────────────
  // USER JUNCTION TABLES
  // ──────────────────────────────────────────────

  // USER ROLES
  await db.schema
    .createTable('user_roles')
    .addColumn('user_id', 'integer', (col) => col.notNull().references('users.id'))
    .addColumn('role_id', 'integer', (col) => col.notNull().references('roles.id'))
    .addPrimaryKeyConstraint('user_roles_pkey', ['user_id', 'role_id'])
    .execute();

  await db.schema
    .createIndex('idx_user_roles_role_id')
    .on('user_roles')
    .column('role_id')
    .execute();

  // USER DEVICES
  await db.schema
    .createTable('user_devices')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col
        .unique()
        .notNull()
        .defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('user_id', 'integer', (col) => col.notNull().references('users.id'))
    .addColumn('firebase_id', 'varchar(150)')
    .addColumn('device_fingerprint', 'varchar(255)')
    .addColumn('device_browser', 'varchar(100)')
    .addColumn('device_browser_version', 'varchar(25)')
    .addColumn('device_imei', 'varchar(100)')
    .addColumn('device_model', 'varchar(100)')
    .addColumn('device_type', 'varchar(50)')
    .addColumn('device_vendor', 'varchar(50)')
    .addColumn('device_os', 'varchar(25)')
    .addColumn('device_os_version', 'varchar(25)')
    .addColumn('device_platform', sql`user_device_platform`, (col) => col.notNull())
    .addColumn('user_agent', 'text')
    .addColumn('app_version', 'varchar(25)', (col) => col.notNull())
    .addColumn('created_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamp', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema
    .createIndex('idx_user_devices_user_id')
    .on('user_devices')
    .column('user_id')
    .execute();

  // ──────────────────────────────────────────────
  // ROLE JUNCTION TABLES
  // ──────────────────────────────────────────────

  // ROLE PERMISSIONS
  await db.schema
    .createTable('role_permissions')
    .addColumn('role_id', 'integer', (col) => col.notNull().references('roles.id'))
    .addColumn('permission_id', 'integer', (col) => col.notNull().references('permissions.id'))
    .addPrimaryKeyConstraint('role_permissions_pkey', ['role_id', 'permission_id'])
    .execute();

  await db.schema
    .createIndex('idx_role_permissions_permission_id')
    .on('role_permissions')
    .column('permission_id')
    .execute();
}

export async function down(db: Kysely<DB>): Promise<void> {
  await db.schema.dropTable('role_permissions').ifExists().execute();
  await db.schema.dropTable('user_devices').ifExists().execute();
  await db.schema.dropTable('user_roles').ifExists().execute();
  await db.schema.dropTable('menus').ifExists().execute();
  await db.schema.dropTable('menu_groups').ifExists().execute();
  await db.schema.dropTable('permissions').ifExists().execute();
  await db.schema.dropTable('roles').ifExists().execute();
  await db.schema.dropTable('otp').ifExists().execute();
  await db.schema.dropTable('users').ifExists().execute();

  await sql`DROP TYPE IF EXISTS otp_type`.execute(db);
  await sql`DROP TYPE IF EXISTS user_device_platform`.execute(db);
}
