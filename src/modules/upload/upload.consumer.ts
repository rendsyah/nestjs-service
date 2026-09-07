import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import fs from 'fs';
import sharp from 'sharp';

import { JobContext } from 'src/commons/decorators';
import { AppLoggerService } from 'src/commons/logger';
import { deleteFile, getFilePath, JobRequest, serializeError } from 'src/commons/utils';

import { ProcessUploadDto } from './dto';
import { UPLOAD_CONSTANTS } from './upload.constant';

@Processor(UPLOAD_CONSTANTS.QUEUE.NAME)
export class UploadConsumer extends WorkerHost {
  constructor(private readonly loggerService: AppLoggerService) {
    super();
    this.loggerService.setContext(UploadConsumer.name);
  }

  private async processImage(originPath: string, filePath: string) {
    await sharp(originPath)
      .resize(800, null, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 75 })
      .toFile(filePath);
  }

  private async processFile(originPath: string, filePath: string) {
    await fs.promises.copyFile(originPath, filePath);
  }

  @JobContext()
  async process(job: JobRequest<ProcessUploadDto>) {
    this.loggerService.info('Upload: processing job', {
      job_id: job.id,
      job_name: job.name,
      data: job.data.data,
    });

    const { filename, old_filename } = job.data.data;
    const { originPath, filePath } = getFilePath(filename);

    const isImage = /\.(jpe?g|png|webp|gif|avif)$/i.test(filename);

    if (isImage) {
      await this.processImage(originPath, filePath);
    } else {
      await this.processFile(originPath, filePath);
    }

    await fs.promises.unlink(originPath);

    if (old_filename) {
      await deleteFile(old_filename);
    }

    this.loggerService.info('Upload: job processed successfully', {
      job_id: job.id,
      job_name: job.name,
      data: job.data.data,
    });
  }

  @JobContext()
  @OnWorkerEvent('failed')
  onFailed(job: JobRequest<ProcessUploadDto>, error: Error): void {
    this.loggerService.error('Upload: job failed', {
      job_id: job.id,
      job_name: job.name,
      data: job.data.data,
      attempts: job.attemptsMade,
      error: serializeError(error),
    });
  }
}
