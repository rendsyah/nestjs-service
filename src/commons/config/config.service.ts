import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type AppConfigTypes = {
  APP_ENV: string;
  APP_NAME: string;
  APP_DOCS_ENABLED: boolean;
  APP_PORT: number;
  APP_THROTTLER_TTL: number;
  APP_THROTTLER_LIMIT: number;
  DATABASE_TYPE: string;
  DATABASE_URL: string;
  REDIS_URL: string;
  LOG_LEVEL: string;
  LOG_DB_QUERIES: boolean;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: number;
  UPLOAD_JWT_SECRET: string;
  UPLOAD_JWT_EXPIRES_IN: number;
  CRYPTO_SECRET: string;
};

@Injectable()
export class AppConfigService {
  constructor(private configService: ConfigService<AppConfigTypes>) {}

  get APP_ENV(): string {
    return this.configService.getOrThrow('APP_ENV', { infer: true });
  }

  get APP_NAME(): string {
    return this.configService.getOrThrow('APP_NAME', { infer: true });
  }

  get APP_DOCS_ENABLED(): boolean {
    return this.configService.getOrThrow('APP_DOCS_ENABLED') === 'true';
  }

  get APP_PORT(): number {
    return Number(this.configService.getOrThrow('APP_PORT', { infer: true }));
  }

  get APP_THROTTLER_TTL(): number {
    return Number(this.configService.getOrThrow('APP_THROTTLER_TTL', { infer: true }));
  }

  get APP_THROTTLER_LIMIT(): number {
    return Number(this.configService.getOrThrow('APP_THROTTLER_LIMIT', { infer: true }));
  }

  get DATABASE_TYPE(): string {
    return this.configService.getOrThrow('DATABASE_TYPE', { infer: true });
  }

  get DATABASE_URL(): string {
    return this.configService.getOrThrow('DATABASE_URL', { infer: true });
  }

  get REDIS_URL(): string {
    return this.configService.getOrThrow('REDIS_URL', { infer: true });
  }

  get LOG_LEVEL(): string {
    return this.configService.getOrThrow('LOG_LEVEL', { infer: true });
  }

  get LOG_DB_QUERIES(): boolean {
    return this.configService.getOrThrow('LOG_DB_QUERIES') === 'true';
  }

  get JWT_SECRET(): string {
    return this.configService.getOrThrow('JWT_SECRET', { infer: true });
  }

  get JWT_EXPIRES_IN(): number {
    return Number(this.configService.getOrThrow('JWT_EXPIRES_IN', { infer: true }));
  }

  get UPLOAD_JWT_SECRET(): string {
    return this.configService.getOrThrow('UPLOAD_JWT_SECRET', { infer: true });
  }

  get UPLOAD_JWT_EXPIRES_IN(): number {
    return Number(this.configService.getOrThrow('UPLOAD_JWT_EXPIRES_IN', { infer: true }));
  }

  get CRYPTO_SECRET(): string {
    return this.configService.getOrThrow('CRYPTO_SECRET', { infer: true });
  }
}
