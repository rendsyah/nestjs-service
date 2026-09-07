import { Test, TestingModule } from '@nestjs/testing';

import { CacheService } from 'src/commons/cache';
import { DB_CONNECTION } from 'src/datasources/databases';

import { PermissionService } from './permission.service';

describe('PermissionService', () => {
  let service: PermissionService;
  let cacheService: jest.Mocked<CacheService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionService,
        {
          provide: CacheService,
          useValue: {
            getOrSet: jest.fn(),
          },
        },
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            insertInto: jest.fn(),
            fn: { countAll: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<PermissionService>(PermissionService);
    cacheService = module.get(CacheService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(cacheService).toBeDefined();
  });
});
