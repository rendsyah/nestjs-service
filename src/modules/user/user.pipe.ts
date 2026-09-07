import { z } from 'zod';

export const DetailUserSchema = z.object({
  id: z.string().uuid(),
});

export const ListUserSchema = z.object({
  page: z.preprocess((value) => Number(value), z.number().min(1)),
  limit: z.preprocess((value) => Number(value), z.number().min(1).max(100)),
  status: z
    .preprocess((value) => Number(value), z.number().min(0).max(1))
    .optional()
    .describe('0 -> inactive, 1 -> active'),
  orderBy: z
    .enum(['id', 'name', 'email', 'phone', 'status', 'last_login_at', 'created_at'])
    .optional(),
  sort: z.enum(['asc', 'desc']).optional(),
  search: z.string().min(1).trim().optional(),
  startDate: z.string().date().optional().describe('2025-06-01'),
  endDate: z.string().date().optional().describe('2025-06-31'),
});

export const ExportUserSchema = ListUserSchema.omit({
  page: true,
  limit: true,
});

export const CreateUserSchema = z.object({
  roles: z.array(z.string().uuid()).min(1),
  username: z.string().min(1).max(25).toLowerCase(),
  password: z.string().min(8),
  name: z.string().min(1).max(100),
  email: z.string().email().max(100).toLowerCase(),
  phone: z
    .string()
    .min(1)
    .max(25)
    .regex(/^(62|08)[0-9]{7,20}$/, 'Invalid phone number'),
});

export const UpdateUserSchema = CreateUserSchema.omit({
  password: true,
}).extend({
  status: z.number().min(0).max(1),
});

export const UpdateAccountUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(100).toLowerCase(),
  phone: z
    .string()
    .min(1)
    .max(25)
    .regex(/^(62|08)[0-9]{7,20}$/, 'Invalid phone number'),
  image: z.string(),
});

export const ChangePasswordUserSchema = z.object({
  old_password: z.string().min(1),
  new_password: z.string().min(8),
});
