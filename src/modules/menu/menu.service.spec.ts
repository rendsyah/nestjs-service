import { Test, TestingModule } from '@nestjs/testing';

import { DB_CONNECTION } from 'src/datasources/databases';

import { MenuService } from './menu.service';

describe('MenuService', () => {
  let service: MenuService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MenuService,
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            updateTable: jest.fn(),
            fn: { countAll: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<MenuService>(MenuService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
