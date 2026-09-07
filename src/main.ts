// sort-imports-ignore
import 'dotenv/config';
import './commons/otel';

import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { setupSwagger } from './commons/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();
  app.enableCors();
  app.use(helmet());
  app.use(urlencoded({ extended: true }));
  app.use(json({ limit: '50mb' }));

  app.setGlobalPrefix('/api');
  app.enableVersioning({ type: VersioningType.URI });

  if (AppModule.docs_enable) {
    setupSwagger(app);
  }

  await app.listen(AppModule.port, () => console.log(`SERVER RUNNING ON PORT ${AppModule.port}`));
}
void bootstrap();
