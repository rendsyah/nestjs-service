import { TIME } from 'src/commons/constants';

export const CRON_CONSTANTS = {
  MAX_AGE_MS: 1 * TIME.DAY_MS,
  BATCH_LIMIT: 1000,
} as const;
