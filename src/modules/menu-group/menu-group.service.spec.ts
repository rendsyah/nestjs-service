import { Test, TestingModule } from '@nestjs/testing';

import { DB_CONNECTION } from 'src/datasources/databases';

import { MenuGroupService } from './menu-group.service';

describe('MenuGroupService', () => {
  let service: MenuGroupService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MenuGroupService,
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            insertInto: jest.fn(),
            updateTable: jest.fn(),
            fn: { countAll: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<MenuGroupService>(MenuGroupService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
