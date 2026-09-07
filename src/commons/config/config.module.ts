import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppConfigService } from './config.service';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
  ],
  providers: [
    AppConfigService,
    {
      provide: ThrottlerStorageRedisService,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => new ThrottlerStorageRedisService(config.REDIS_URL),
    },
  ],
  exports: [AppConfigService, ThrottlerStorageRedisService],
})
export class AppConfigModule {}
