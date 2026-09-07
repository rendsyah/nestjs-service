import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import type { Pool } from 'pg';

import { DatabaseProvider, PG_POOL, PoolProvider } from './database.provider';

@Global()
@Module({
  providers: [PoolProvider, DatabaseProvider],
  exports: [PoolProvider, DatabaseProvider],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
