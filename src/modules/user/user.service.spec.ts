import { Test, TestingModule } from '@nestjs/testing';

import { DB_CONNECTION, PG_POOL } from 'src/datasources/databases';

import { MenuService } from '../menu/menu.service';
import { PermissionService } from '../permission/permission.service';
import { UploadService } from '../upload/upload.service';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let menusService: jest.Mocked<MenuService>;
  let permissionService: jest.Mocked<PermissionService>;
  let uploadService: jest.Mocked<UploadService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: MenuService,
          useValue: {
            getUserTree: jest.fn(),
          },
        },
        {
          provide: PermissionService,
          useValue: {
            getUserKeys: jest.fn(),
          },
        },
        {
          provide: UploadService,
          useValue: {
            process: jest.fn(),
          },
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
        {
          provide: PG_POOL,
          useValue: {
            connect: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    menusService = module.get(MenuService);
    permissionService = module.get(PermissionService);
    uploadService = module.get(UploadService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(menusService).toBeDefined();
    expect(permissionService).toBeDefined();
    expect(uploadService).toBeDefined();
  });
});
