import { HttpStatus } from '@nestjs/common';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';

import { ApiContract, SkipLogging, SkipTimeout } from 'src/commons/decorators';

import { HealthResponseDto } from './dto';
import { KyselyHealthIndicator } from './kysely.health';
import { RedisHealthIndicator } from './redis.health';

@ApiTags('Health')
@Controller({
  path: 'health',
  version: '1',
})
export class HealthController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly kyselyHealthIndicator: KyselyHealthIndicator,
    private readonly redisHealthIndicator: RedisHealthIndicator,
  ) {}

  @Get()
  @SkipLogging()
  @SkipTimeout()
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOperation({ summary: 'Health Check' })
  @ApiContract({
    response: HealthResponseDto,
    status: HttpStatus.OK,
    withAuth: false,
    withForbidden: false,
    withNotFound: false,
  })
  check() {
    return this.healthCheckService.check([
      () => this.kyselyHealthIndicator.isHealthy('database'),
      () => this.redisHealthIndicator.isHealthy('redis'),
    ]);
  }
}
