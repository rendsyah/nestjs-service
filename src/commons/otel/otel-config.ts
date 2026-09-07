import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-grpc';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import {
  ConsoleMetricExporter,
  MetricReader,
  PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics';
import { tracing } from '@opentelemetry/sdk-node';

type SpanProcessorBuilder = (collectorUrl: string) => tracing.SpanProcessor;

const SPAN_PROCESSOR_BUILDERS: Record<string, SpanProcessorBuilder> = {
  otlp: (collectorUrl) => {
    return new tracing.BatchSpanProcessor(new OTLPTraceExporter({ url: collectorUrl }));
  },
  console: () => {
    return new tracing.BatchSpanProcessor(new tracing.ConsoleSpanExporter());
  },
};

type MetricReaderBuilder = (collectorUrl: string, exportIntervalMillis: number) => MetricReader;

const METRIC_READER_BUILDERS: Record<string, MetricReaderBuilder> = {
  otlp: (collectorUrl, exportIntervalMillis) =>
    new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({ url: collectorUrl }),
      exportIntervalMillis,
    }),
  console: (_, exportIntervalMillis) =>
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
      exportIntervalMillis,
    }),
};

export const parseExporters = (value: string | undefined, fallback: string): string[] => {
  const list = (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');

  if (list.includes('none')) {
    return [];
  }

  return list.length > 0 ? [...new Set(list)] : [fallback];
};

export const buildSpanProcessors = (
  exporters: string[],
  collectorUrl: string,
): tracing.SpanProcessor[] => {
  if (exporters.length === 0) {
    return [new tracing.NoopSpanProcessor()];
  }

  return exporters
    .filter((exporter) => exporter in SPAN_PROCESSOR_BUILDERS)
    .map((exporter) => SPAN_PROCESSOR_BUILDERS[exporter](collectorUrl));
};

export const buildMetricReaders = (
  exporters: string[],
  collectorUrl: string,
  exportIntervalMillis: number,
): MetricReader[] =>
  exporters
    .filter((exporter) => exporter in METRIC_READER_BUILDERS)
    .map((exporter) => METRIC_READER_BUILDERS[exporter](collectorUrl, exportIntervalMillis));
