import { createZodDto } from 'nestjs-zod';

import {
  CreateMenuGroupSchema,
  DetailMenuGroupSchema,
  ListMenuGroupSchema,
  UpdateMenuGroupSchema,
} from '../menu-group.pipe';

export class DetailMenuGroupDto extends createZodDto(DetailMenuGroupSchema) {}

export class ListMenuGroupDto extends createZodDto(ListMenuGroupSchema) {}

export class CreateMenuGroupDto extends createZodDto(CreateMenuGroupSchema) {}

export class UpdateMenuGroupDto extends createZodDto(UpdateMenuGroupSchema) {}
