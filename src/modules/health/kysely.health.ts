import { Inject, Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';
import { Kysely } from 'kysely';

import { DB, DB_CONNECTION } from 'src/datasources/databases';

@Injectable()
export class KyselyHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @Inject(DB_CONNECTION) private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle is healthy kysely
   * @param key
   * @returns
   */
  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.db.selectFrom('users').select('id').limit(1).execute();
      return indicator.up();
    } catch (error) {
      return indicator.down({ message: (error as Error).message });
    }
  }
}
