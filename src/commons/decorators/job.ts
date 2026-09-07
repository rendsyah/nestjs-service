import { context, propagation, Span, trace } from '@opentelemetry/api';

import type { JobRequest } from '../utils/types';

type AsyncJobHandler<T, TResult = unknown> = (
  job: JobRequest<T>,
  ...args: readonly unknown[]
) => Promise<TResult>;

const tracer = trace.getTracer('nestjs-service');

export function JobContext(): MethodDecorator {
  return <T>(
    _target: object,
    _propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<T>,
  ): TypedPropertyDescriptor<T> | void => {
    const originalMethod = descriptor.value;

    if (!originalMethod) {
      return descriptor;
    }

    descriptor.value = async function (
      this: unknown,
      job: JobRequest<unknown>,
      ...args: readonly unknown[]
    ): Promise<unknown> {
      const { traceparent, tracestate } = job.data?.metadata ?? {};

      const parentContext = traceparent
        ? propagation.extract(context.active(), { traceparent, tracestate })
        : context.active();

      const handler = originalMethod as AsyncJobHandler<unknown, unknown>;

      const span: Span = tracer.startSpan(
        `queue.${job.name ?? 'unknown'}`,
        { attributes: { 'messaging.operation': 'process', 'messaging.message.id': job.id } },
        parentContext,
      );

      return context.with(trace.setSpan(context.active(), span), async (): Promise<unknown> => {
        try {
          const result = await handler.call(this, job, ...args);
          span.end();
          return result;
        } catch (error) {
          span.recordException(error instanceof Error ? error : new Error(String(error)));
          span.end();
          throw error;
        }
      });
    } as T;

    return descriptor;
  };
}
