import { createKeyv } from '@keyv/redis';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { BullModule } from '@nestjs/bullmq';
import { CacheModule } from '@nestjs/cache-manager';
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  OnApplicationShutdown,
  RequestMethod,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';
import { resolve } from 'path';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppCacheModule } from './commons/cache';
import { AppConfigModule, AppConfigService } from './commons/config';
import { TIME } from './commons/constants';
import { AllExceptionsFilter } from './commons/filters';
import {
  LoggingInterceptor,
  TimeoutInterceptor,
  TransformInterceptor,
} from './commons/interceptors';
import { AppLoggerModule } from './commons/logger';
import { TraceMiddleware } from './commons/middlewares';
import { sdk } from './commons/otel';
import { AppQueueModule } from './commons/queue';
import { DatabaseModule } from './datasources/databases/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { CronModule } from './modules/cron/cron.module';
import { HealthModule } from './modules/health/health.module';
import { MenuGroupModule } from './modules/menu-group/menu-group.module';
import { MenuModule } from './modules/menu/menu.module';
import { PermissionModule } from './modules/permission/permission.module';
import { RoleModule } from './modules/role/role.module';
import { UploadModule } from './modules/upload/upload.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: resolve(process.cwd(), '..', 'public'),
      serveRoot: '/assets',
      exclude: ['/api/v1/*path'],
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfigService: AppConfigService) => ({
        stores: [
          createKeyv(appConfigService.REDIS_URL, {
            connectionTimeout: 10 * TIME.SECOND_MS,
          }),
        ],
      }),
    }),
    BullModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfigService: AppConfigService) => ({
        connection: {
          url: appConfigService.REDIS_URL,
          connectTimeout: 10 * TIME.SECOND_MS,
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService, ThrottlerStorageRedisService],
      useFactory: (config: AppConfigService, storage: ThrottlerStorageRedisService) => ({
        throttlers: [
          {
            ttl: config.APP_THROTTLER_TTL,
            limit: config.APP_THROTTLER_LIMIT,
          },
        ],
        storage,
      }),
    }),
    AppCacheModule,
    AppConfigModule,
    AppLoggerModule,
    AppQueueModule,
    DatabaseModule,

    AuthModule,
    CronModule,
    HealthModule,
    MenuGroupModule,
    MenuModule,
    PermissionModule,
    RoleModule,
    UploadModule,
    UserModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule implements NestModule, OnApplicationShutdown {
  static port: number;
  static docs_enable: boolean;

  constructor(private readonly appConfigService: AppConfigService) {
    AppModule.port = this.appConfigService.APP_PORT;
    AppModule.docs_enable = this.appConfigService.APP_DOCS_ENABLED;
  }

  async onApplicationShutdown(): Promise<void> {
    await sdk
      .shutdown()
      .then(() => console.log('OTel SDK shut down'))
      .catch((error) => console.error('Error shutting down OTel SDK', error));
  }

  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TraceMiddleware).forRoutes({ path: '/v1/*path', method: RequestMethod.ALL });
  }
}
