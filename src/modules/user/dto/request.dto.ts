import { createZodDto } from 'nestjs-zod';

import {
  ChangePasswordUserSchema,
  CreateUserSchema,
  DetailUserSchema,
  ExportUserSchema,
  ListUserSchema,
  UpdateAccountUserSchema,
  UpdateUserSchema,
} from '../user.pipe';

export class DetailUserDto extends createZodDto(DetailUserSchema) {}

export class ListUserDto extends createZodDto(ListUserSchema) {}

export class ExportUserDto extends createZodDto(ExportUserSchema) {}

export class CreateUserDto extends createZodDto(CreateUserSchema) {}

export class UpdateUserDto extends createZodDto(UpdateUserSchema) {}

export class UpdateAccountUserDto extends createZodDto(UpdateAccountUserSchema) {}

export class ChangePasswordUserDto extends createZodDto(ChangePasswordUserSchema) {}
