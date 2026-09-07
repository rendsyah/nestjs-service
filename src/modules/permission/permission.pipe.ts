import { z } from 'zod';

export const DetailPermissionSchema = z.object({
  id: z.string().uuid(),
});

export const ListPermissionSchema = z.object({
  page: z.preprocess((value) => Number(value), z.number().min(1)),
  limit: z.preprocess((value) => Number(value), z.number().min(1).max(100)),
  orderBy: z
    .enum(['id', 'name', 'key', 'resource', 'action', 'description', 'created_at'])
    .optional(),
  sort: z.enum(['asc', 'desc']).optional(),
  search: z.string().min(1).trim().optional(),
  startDate: z.string().date().optional().describe('2025-06-01'),
  endDate: z.string().date().optional().describe('2025-06-31'),
});

export const CreatePermissionSchema = z.object({
  name: z.string().min(1).max(150),
  key: z.string().min(1).max(150).toLowerCase(),
  resource: z.string().min(1).max(50).toLowerCase(),
  action: z.string().min(1).max(20).toLowerCase(),
  description: z.string().min(1),
});
