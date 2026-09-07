import { TIME } from 'src/commons/constants';

export const AUTH_CONSTANTS = {
  OTP: {
    TTL_MS: 10 * TIME.MINUTE_MS,
    RATE_LIMIT_MS: 1 * TIME.MINUTE_MS,
    MAX_ATTEMPTS: 5,
  },
  RESET_PASSWORD: {
    TTL_MS: 10 * TIME.MINUTE_MS,
  },
} as const;
