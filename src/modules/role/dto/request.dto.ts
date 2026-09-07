import { createZodDto } from 'nestjs-zod';

import { CreateRoleSchema, DetailRoleSchema, ListRoleSchema, UpdateRoleSchema } from '../role.pipe';

export class DetailRoleDto extends createZodDto(DetailRoleSchema) {}

export class ListRoleDto extends createZodDto(ListRoleSchema) {}

export class CreateRoleDto extends createZodDto(CreateRoleSchema) {}

export class UpdateRoleDto extends createZodDto(UpdateRoleSchema) {}
