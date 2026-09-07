import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiContract, SkipLogging, SkipTimeout } from 'src/commons/decorators';
import { CronGuard } from 'src/commons/guards';

import { CronService } from './cron.service';
import { CleanupCronResponse } from './dto';

@ApiTags('Cron')
@Controller({
  path: 'cron',
  version: '1',
})
@UseGuards(CronGuard)
export class CronController {
  constructor(private readonly cronService: CronService) {}

  @Get('cleanup')
  @SkipLogging()
  @SkipTimeout()
  @ApiOperation({ summary: 'Cleanup Cron' })
  @ApiContract({
    response: CleanupCronResponse,
    withForbidden: false,
    withNotFound: false,
  })
  async cleanup(): Promise<CleanupCronResponse> {
    return await this.cronService.cleanup();
  }
}
