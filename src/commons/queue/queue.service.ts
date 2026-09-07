import { Injectable } from '@nestjs/common';
import { context, isSpanContextValid, propagation, Span, trace } from '@opentelemetry/api';
import { JobsOptions, Queue } from 'bullmq';

import type { JobMetadata } from '../utils/types';

const tracer = trace.getTracer('nestjs-service');

@Injectable()
export class AppQueueService {
  private extractPropagation(): JobMetadata {
    const active = context.active();
    const spanContext = trace.getSpan(active)?.spanContext();

    if (spanContext !== undefined && isSpanContextValid(spanContext)) {
      return this.injectPropagation();
    }

    const rootSpan: Span = tracer.startSpan('publish.queue', {});

    try {
      return context.with(
        trace.setSpan(active, rootSpan),
        (): JobMetadata => this.injectPropagation(),
      );
    } finally {
      rootSpan.end();
    }
  }

  private injectPropagation(): JobMetadata {
    const carrier: Record<string, string> = {};
    propagation.inject(context.active(), carrier);

    return {
      traceparent: carrier['traceparent'],
      tracestate: carrier['tracestate'],
    };
  }

  async add<T>(
    queue: Queue,
    name: string,
    data: T,
    options?: JobsOptions,
  ): Promise<{ data: T; metadata: JobMetadata }> {
    const metadata = this.extractPropagation();

    const payload = {
      data,
      metadata,
    };

    await queue.add(name, payload, options);

    return payload;
  }
}
