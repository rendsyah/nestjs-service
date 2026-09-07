import { createZodDto } from 'nestjs-zod';

import { SendNotificationSchema } from '../notification.pipe';

export class SendNotificationDto extends createZodDto(SendNotificationSchema) {}
