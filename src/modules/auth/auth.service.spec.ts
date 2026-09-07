import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { CacheService } from 'src/commons/cache';
import { AppConfigService } from 'src/commons/config';
import { DB_CONNECTION } from 'src/datasources/databases';

import { NotificationService } from '../notification/notification.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let configService: jest.Mocked<AppConfigService>;
  let cacheService: jest.Mocked<CacheService>;
  let jwtService: jest.Mocked<JwtService>;
  let notificationService: jest.Mocked<NotificationService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AppConfigService,
          useValue: {
            JWT_SECRET: 'secret',
            JWT_EXPIRES_IN: 24 * 60 * 60,
          },
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
          },
        },
        {
          provide: NotificationService,
          useValue: {
            sendOtp: jest.fn(),
          },
        },
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            insertInto: jest.fn(),
            updateTable: jest.fn(),
            transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    configService = module.get(AppConfigService);
    cacheService = module.get(CacheService);
    jwtService = module.get(JwtService);
    notificationService = module.get(NotificationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(configService).toBeDefined();
    expect(cacheService).toBeDefined();
    expect(jwtService).toBeDefined();
    expect(notificationService).toBeDefined();
  });
});
