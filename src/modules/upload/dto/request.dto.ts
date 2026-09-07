import { createZodDto } from 'nestjs-zod';

import { PresignUploadSchema, ProcessUploadSchema } from '../upload.pipe';

export class PresignUploadDto extends createZodDto(PresignUploadSchema) {}

export class ProcessUploadDto extends createZodDto(ProcessUploadSchema) {}
