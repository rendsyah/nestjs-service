import { z } from 'zod';

export const DetailMenuSchema = z.object({
  id: z.string().uuid(),
});

export const UpdateMenuSchema = z.object({
  menu_group_id: z.string().uuid().nullable(),
  name: z.string().min(1),
  description: z.string().min(1),
  sort: z.number().min(0),
  parent_id: z.string().uuid().nullable(),
});
