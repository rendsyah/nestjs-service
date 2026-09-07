import type { Job } from 'bullmq';

export type Nullable<T> = T | null;

export type JobMetadata = {
  traceparent?: string;
  tracestate?: string;
};

export type JobRequest<T> = Job<{
  data: T;
  metadata: JobMetadata;
}>;
