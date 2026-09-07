import { context, isSpanContextValid, trace } from '@opentelemetry/api';

export const getOtelTraceId = (): string | undefined => {
  const span = trace.getSpan(context.active());

  if (!span) {
    return undefined;
  }

  const spanContext = span.spanContext();

  if (!isSpanContextValid(spanContext)) {
    return undefined;
  }

  return spanContext.traceId;
};

export const getOtelTraceparent = (): string | undefined => {
  const span = trace.getSpan(context.active());

  if (!span) {
    return undefined;
  }

  const spanContext = span.spanContext();

  if (!isSpanContextValid(spanContext)) {
    return undefined;
  }

  const flags = spanContext.traceFlags.toString(16).padStart(2, '0');

  return `00-${spanContext.traceId}-${spanContext.spanId}-${flags}`;
};
