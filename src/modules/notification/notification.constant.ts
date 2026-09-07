import { TIME } from 'src/commons/constants';

export const NOTIFICATION_CONSTANTS = {
  QUEUE: {
    NAME: 'notification',
    JOB: 'notification.send.job',
    ATTEMPT: 3,
    BACKOFF_MS: 5 * TIME.SECOND_MS,
    REMOVE_ON_COMPLETE: true,
  },
} as const;
