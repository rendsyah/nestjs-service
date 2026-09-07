import { Test, TestingModule } from '@nestjs/testing';

import { CacheService } from 'src/commons/cache';
import { DB_CONNECTION } from 'src/datasources/databases';

import { RoleService } from './role.service';

describe('RoleService', () => {
  let service: RoleService;
  let cacheService: jest.Mocked<CacheService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoleService,
        {
          provide: CacheService,
          useValue: { del: jest.fn() },
        },
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            insertInto: jest.fn(),
            updateTable: jest.fn(),
            deleteFrom: jest.fn(),
            transaction: jest.fn(),
            fn: { countAll: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<RoleService>(RoleService);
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
