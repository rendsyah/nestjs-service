import { createZodDto } from 'nestjs-zod';

import { DetailMenuSchema, UpdateMenuSchema } from '../menu.pipe';

export class DetailMenuDto extends createZodDto(DetailMenuSchema) {}

export class UpdateMenuDto extends createZodDto(UpdateMenuSchema) {}
