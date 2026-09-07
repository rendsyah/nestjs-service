import { Test, TestingModule } from '@nestjs/testing';

import { AppLoggerService } from 'src/commons/logger';
import { DB_CONNECTION } from 'src/datasources/databases';

import { CronService } from './cron.service';

describe('CronService', () => {
  let service: CronService;
  let loggerService: AppLoggerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CronService,
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            deleteFrom: jest.fn(),
          },
        },
        {
          provide: AppLoggerService,
          useValue: {
            setContext: jest.fn(),
            info: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CronService>(CronService);
    loggerService = module.get<AppLoggerService>(AppLoggerService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(loggerService).toBeDefined();
  });
});
