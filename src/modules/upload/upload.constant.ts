import { TIME } from 'src/commons/constants';

export const UPLOAD_CONSTANTS = {
  UPLOAD: {
    MAX_FILE_SIZE: 10 * 1024 * 1024,
  },
  QUEUE: {
    NAME: 'upload',
    JOB: 'upload.process.job',
    ATTEMPT: 3,
    BACKOFF_MS: 5 * TIME.SECOND_MS,
    REMOVE_ON_COMPLETE: true,
  },
} as const;
