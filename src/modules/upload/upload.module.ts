import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UploadConsumer } from './upload.consumer';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';

@Module({
  imports: [BullModule.registerQueue({ name: 'upload' })],
  controllers: [UploadController],
  providers: [UploadService, UploadConsumer, JwtService],
  exports: [UploadService],
})
export class UploadModule {}
