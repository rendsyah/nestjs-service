import { promises as fs } from 'fs';
import {
  FileMigrationProvider,
  Kysely,
  type MigrationResult,
  Migrator,
  PostgresDialect,
} from 'kysely';
import path from 'path';
import { Pool } from 'pg';

import { DB } from './databases';

async function migrate() {
  const db = new Kysely<DB>({
    dialect: new PostgresDialect({
      pool: new Pool({
        connectionString: process.env.DATABASE_URL,
      }),
    }),
  });

  const migrator = new Migrator({
    db,
    provider: new FileMigrationProvider({
      fs,
      path,
      migrationFolder: path.join(__dirname, 'migrations'),
    }),
  });

  const command = process.argv[2];

  let error: unknown;
  let results: MigrationResult[] | undefined;

  if (!command || command === 'latest') {
    ({ error, results } = await migrator.migrateToLatest());
  } else if (command === 'rollback') {
    ({ error, results } = await migrator.migrateDown());
  } else {
    console.error(`Unknown command: ${command}`);
    console.log('Usage: ts-node migration-runner.ts [latest|rollback]');
    await db.destroy();
    process.exit(1);
  }

  if (results) {
    for (const result of results) {
      if (result.status === 'Success') {
        console.log(
          `Migration "${result.migrationName}" executed successfully (${result.direction})`,
        );
      } else if (result.status === 'Error') {
        console.error(`Migration "${result.migrationName}" failed`);
      }
    }
  }

  if (error) {
    console.error('Migration failed:', error);
    await db.destroy();
    process.exit(1);
  }

  await db.destroy();
}

migrate().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
