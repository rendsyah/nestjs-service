import { promises as fs } from 'fs';
import { Kysely, PostgresDialect } from 'kysely';
import path from 'path';
import { Pool } from 'pg';

import { DB } from './databases';

async function seedRunner() {
  const db = new Kysely<DB>({
    dialect: new PostgresDialect({
      pool: new Pool({
        connectionString: process.env.DATABASE_URL,
      }),
    }),
  });

  const seedsDir = path.join(__dirname, 'seeds');
  const seedFiles = (await fs.readdir(seedsDir))
    .filter((file) => file.endsWith('.ts') || file.endsWith('.js'))
    .map((file) => file.replace(/\.(ts|js)$/, ''))
    .sort();

  const seedName = process.argv[2];
  const seedsToRun = seedName ? [seedName] : seedFiles;

  if (seedsToRun.length === 0) {
    console.error('No seeds found');
    await db.destroy();
    process.exit(1);
  }

  try {
    for (const name of seedsToRun) {
      if (!seedFiles.includes(name)) {
        console.error(`Seed "${name}" not found. Available seeds: ${seedFiles.join(', ')}`);
        await db.destroy();
        process.exit(1);
      }

      const seedModule = await import(`./seeds/${name}`);
      await seedModule.seed(db);
      console.log(`Seed "${name}" executed successfully`);
    }
  } catch (error) {
    console.error('Seed runner failed:', error);
    await db.destroy();
    process.exit(1);
  }

  await db.destroy();
}

seedRunner().catch((error) => {
  console.error('Seed runner failed:', error);
  process.exit(1);
});
