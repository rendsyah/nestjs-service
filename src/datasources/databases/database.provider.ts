import { Provider } from '@nestjs/common';
import { Kysely, PostgresDialect, KyselyPlugin } from 'kysely';
import { Pool } from 'pg';

import { AppConfigService } from 'src/commons/config';
import { TIME } from 'src/commons/constants';
import { AppLoggerService } from 'src/commons/logger';

import { DB } from './database.model';
import { LoggingPlugin } from './plugins';

export const DB_CONNECTION = Symbol('DB_CONNECTION');
export const PG_POOL = Symbol('PG_POOL');

export const PoolProvider: Provider = {
  provide: PG_POOL,
  inject: [AppConfigService],
  useFactory: (configService: AppConfigService): Pool => {
    return new Pool({
      connectionString: configService.DATABASE_URL,
      min: 2,
      max: 20,
      idleTimeoutMillis: 10 * TIME.SECOND_MS,
      connectionTimeoutMillis: 10 * TIME.SECOND_MS,
    });
  },
};

export const DatabaseProvider: Provider = {
  provide: DB_CONNECTION,
  inject: [PG_POOL, AppLoggerService, AppConfigService],
  useFactory: (
    pool: Pool,
    logger: AppLoggerService,
    configService: AppConfigService,
  ): Kysely<DB> => {
    const dialect = new PostgresDialect({ pool });
    const plugins: KyselyPlugin[] = [];

    const shouldLogQueries = configService.LOG_DB_QUERIES;

    if (shouldLogQueries) {
      const compiler = dialect.createQueryCompiler();
      plugins.push(new LoggingPlugin(logger, compiler));
    }

    return new Kysely<DB>({
      dialect,
      plugins,
    });
  },
};
