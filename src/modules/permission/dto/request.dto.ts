import { createZodDto } from 'nestjs-zod';

import {
  CreatePermissionSchema,
  DetailPermissionSchema,
  ListPermissionSchema,
} from '../permission.pipe';

export class DetailPermissionDto extends createZodDto(DetailPermissionSchema) {}

export class ListPermissionDto extends createZodDto(ListPermissionSchema) {}

export class CreatePermissionDto extends createZodDto(CreatePermissionSchema) {}
