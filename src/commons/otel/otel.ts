import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';

import { buildMetricReaders, buildSpanProcessors, parseExporters } from './otel-config';

const {
  APP_NAME,
  APP_ENV,
  APP_VERSION,
  OTEL_TRACES_EXPORTER,
  OTEL_METRICS_EXPORTER,
  OTEL_METRICS_EXPORT_INTERVAL,
  OTEL_COLLECTOR_URL,
  OTEL_RESOURCE_ATTRIBUTES,
} = process.env;

const SERVICE_VERSION = APP_VERSION ?? '1.0.0';
const COLLECTOR_URL = OTEL_COLLECTOR_URL ?? 'http://localhost:4317';
const METRICS_EXPORT_INTERVAL = Number(OTEL_METRICS_EXPORT_INTERVAL ?? 60000);
const ENABLED_INSTRUMENTATIONS = new Set([
  '@opentelemetry/instrumentation-express',
  '@opentelemetry/instrumentation-http',
  '@opentelemetry/instrumentation-ioredis',
  '@opentelemetry/instrumentation-nestjs-core',
  '@opentelemetry/instrumentation-pg',
  '@opentelemetry/instrumentation-undici',
  '@opentelemetry/instrumentation-winston',
]);

const buildResourceAttributes = (): string => {
  const attributes = new Map<string, string>();

  attributes.set(ATTR_DEPLOYMENT_ENVIRONMENT_NAME, APP_ENV!);
  attributes.set(ATTR_SERVICE_VERSION, SERVICE_VERSION);

  for (const pair of (OTEL_RESOURCE_ATTRIBUTES ?? '').split(',')) {
    const [key, ...valueParts] = pair.trim().split('=');

    if (key !== '' && valueParts.length > 0) {
      attributes.set(key.trim(), valueParts.join('=').trim());
    }
  }

  return [...attributes.entries()].map(([key, value]) => `${key}=${value}`).join(',');
};

process.env.OTEL_SERVICE_NAME = APP_NAME;
process.env.OTEL_RESOURCE_ATTRIBUTES = buildResourceAttributes();

const buildInstrumentations = () =>
  getNodeAutoInstrumentations().filter(({ instrumentationName }) =>
    ENABLED_INSTRUMENTATIONS.has(instrumentationName),
  );

const sdk = new NodeSDK({
  spanProcessors: buildSpanProcessors(parseExporters(OTEL_TRACES_EXPORTER, 'otlp'), COLLECTOR_URL),
  metricReaders: buildMetricReaders(
    parseExporters(OTEL_METRICS_EXPORTER, 'otlp'),
    COLLECTOR_URL,
    METRICS_EXPORT_INTERVAL,
  ),
  instrumentations: [buildInstrumentations()],
});

try {
  sdk.start();
} catch (error) {
  console.warn('OpenTelemetry SDK failed to start:', error);
}

export { sdk };
