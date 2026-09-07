import { z } from 'zod';

export const DetailMenuGroupSchema = z.object({
  id: z.string().uuid(),
});

export const ListMenuGroupSchema = z.object({
  page: z.preprocess((value) => Number(value), z.number().min(1)),
  limit: z.preprocess((value) => Number(value), z.number().min(1).max(100)),
  status: z
    .preprocess((value) => Number(value), z.number().min(0).max(1))
    .optional()
    .describe('0 -> inactive, 1 -> active'),
  orderBy: z.enum(['id', 'name', 'sort', 'status', 'created_at']).optional(),
  sort: z.enum(['asc', 'desc']).optional(),
  search: z.string().min(1).trim().optional(),
  startDate: z.string().date().optional().describe('2025-06-01'),
  endDate: z.string().date().optional().describe('2025-06-31'),
});

export const CreateMenuGroupSchema = z.object({
  name: z.string().min(1).max(100),
  sort: z.number().min(0).optional(),
});

export const UpdateMenuGroupSchema = CreateMenuGroupSchema.extend({
  status: z.number().min(0).max(1),
});
