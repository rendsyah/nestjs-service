import { getQueueToken } from '@nestjs/bullmq';
import { Test, TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';

import { AppLoggerService } from 'src/commons/logger';
import { AppQueueService } from 'src/commons/queue';

import { NOTIFICATION_CONSTANTS } from './notification.constant';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let loggerService: AppLoggerService;
  let queueService: AppQueueService;
  let notificationQueue: jest.Mocked<Queue>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: AppLoggerService,
          useValue: {
            setContext: jest.fn(),
            info: jest.fn(),
          },
        },
        {
          provide: AppQueueService,
          useValue: {
            add: jest.fn(),
          },
        },
        {
          provide: getQueueToken(NOTIFICATION_CONSTANTS.QUEUE.NAME),
          useValue: {
            add: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    loggerService = module.get<AppLoggerService>(AppLoggerService);
    queueService = module.get<AppQueueService>(AppQueueService);
    notificationQueue = module.get<jest.Mocked<Queue>>(
      getQueueToken(NOTIFICATION_CONSTANTS.QUEUE.NAME),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(loggerService).toBeDefined();
    expect(queueService).toBeDefined();
    expect(notificationQueue).toBeDefined();
  });
});
