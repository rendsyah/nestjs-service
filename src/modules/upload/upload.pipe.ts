import { z } from 'zod';

export const PresignUploadSchema = z.object({
  context: z.enum(['users']),
  filename: z.string().min(1).max(255),
  filesize: z.number().min(1),
  mimetype: z.enum([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ]),
});

export const ProcessUploadSchema = z.object({
  filename: z.string().min(1),
  old_filename: z.string().min(1).nullable().optional(),
});
