import { getQueueToken } from '@nestjs/bullmq';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';

import { AppConfigService } from 'src/commons/config';
import { AppLoggerService } from 'src/commons/logger';
import { AppQueueService } from 'src/commons/queue';

import { UploadService } from './upload.service';

describe('UploadService', () => {
  let service: UploadService;
  let configService: AppConfigService;
  let loggerService: AppLoggerService;
  let queueService: AppQueueService;
  let jwtService: jest.Mocked<JwtService>;
  let uploadQueue: jest.Mocked<Queue>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UploadService,
        {
          provide: getQueueToken('upload'),
          useValue: {
            add: jest.fn(),
          },
        },
        {
          provide: AppConfigService,
          useValue: {
            JWT_SECRET: 'secret',
          },
        },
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
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UploadService>(UploadService);
    configService = module.get<AppConfigService>(AppConfigService);
    loggerService = module.get<AppLoggerService>(AppLoggerService);
    queueService = module.get<AppQueueService>(AppQueueService);
    jwtService = module.get<jest.Mocked<JwtService>>(JwtService);
    uploadQueue = module.get<jest.Mocked<Queue>>(getQueueToken('upload'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(configService).toBeDefined();
    expect(loggerService).toBeDefined();
    expect(queueService).toBeDefined();
    expect(jwtService).toBeDefined();
    expect(uploadQueue).toBeDefined();
  });
});
