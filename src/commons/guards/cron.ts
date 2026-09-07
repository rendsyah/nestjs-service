import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

import { AppConfigService } from 'src/commons/config';

@Injectable()
export class CronGuard implements CanActivate {
  constructor(private readonly config: AppConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const secret = request.headers['x-cron-secret'];

    if (secret !== this.config.CRYPTO_SECRET) {
      throw new UnauthorizedException();
    }

    return true;
  }
}
