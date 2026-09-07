import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus';

import { CacheService } from 'src/commons/cache';

@Injectable()
export class RedisHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Handle is healthy redis
   * @param key
   * @returns
   */
  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.cacheService.set('health:ping', 'pong', 5000);
      const result = await this.cacheService.get('health:ping');

      if (result !== 'pong') {
        return indicator.down({ message: 'Redis ping/pong mismatch' });
      }

      return indicator.up();
    } catch (error) {
      return indicator.down({ message: (error as Error).message });
    }
  }
}
