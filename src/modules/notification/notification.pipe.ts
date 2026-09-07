import { z } from 'zod';

export const SendNotificationSchema = z.object({
  channel: z.enum(['email']),
  category: z.string(),
  metadata: z.record(z.unknown()).describe('Dynamic metadata for the notification consumer'),
});
