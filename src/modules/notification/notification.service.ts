import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import { AppLoggerService } from 'src/commons/logger';
import { AppQueueService } from 'src/commons/queue';

import { SendNotificationDto } from './dto';
import { NOTIFICATION_CONSTANTS } from './notification.constant';

@Injectable()
export class NotificationService {
  constructor(
    private readonly loggerService: AppLoggerService,
    private readonly queueService: AppQueueService,

    @InjectQueue(NOTIFICATION_CONSTANTS.QUEUE.NAME)
    private readonly notificationQueue: Queue,
  ) {
    this.loggerService.setContext(NotificationService.name);
  }

  /**
   * Handle send notification
   * @param dto
   */
  async send(dto: SendNotificationDto) {
    await this.queueService.add(this.notificationQueue, NOTIFICATION_CONSTANTS.QUEUE.JOB, dto, {
      attempts: NOTIFICATION_CONSTANTS.QUEUE.ATTEMPT,
      backoff: NOTIFICATION_CONSTANTS.QUEUE.BACKOFF_MS,
      removeOnComplete: NOTIFICATION_CONSTANTS.QUEUE.REMOVE_ON_COMPLETE,
    });
    this.loggerService.info('Notification: job added to queue', {
      job_name: NOTIFICATION_CONSTANTS.QUEUE.JOB,
      data: dto,
    });
  }
}
