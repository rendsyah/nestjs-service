# Configuration Reference

All configuration is managed through environment variables in `.env`.

## API

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `APP_NAME` | string | `nestjs-service` | Application name used for logging and identification |
| `APP_ENV` | string | `development` | App deployment environment: `development`, `staging`, `production`. Controls log format and OTel `deployment.environment.name`. `NODE_ENV` is left to standard dependency values (`production`/`development`/`test`) — never set it to `staging` |
| `APP_PORT` | number | `8080` | HTTP server port |
| `APP_DOCS_ENABLED` | boolean | `true` | Enable/disable Swagger UI at `/docs` |
| `APP_THROTTLER_TTL` | number (ms) | `60000` | Rate limit window duration (default: 1 minute) |
| `APP_THROTTLER_LIMIT` | number | `100` | Max requests per TTL window per IP |

## Database

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_TYPE` | string | `pg` | Database dialect (only PostgreSQL supported) |
| `DATABASE_URL` | string | — | PostgreSQL connection string |

**Example:**
```
DATABASE_URL=postgres://user:password@127.0.0.1:5432/db_sample
```

## Redis

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `REDIS_URL` | string | — | Redis connection string |

Used for: caching (RBAC permissions), rate limiting, BullMQ queues.

**Example:**
```
REDIS_URL=redis://127.0.0.1:6379
```

## Logging

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `LOG_LEVEL` | string | `debug` | Minimum log level: `debug`, `info`, `warn`, `error` |
| `LOG_DB_QUERIES` | boolean | `false` | Log database queries (debug level, development only) |

**Recommended values:**
- **Production:** `LOG_LEVEL=info` and `LOG_DB_QUERIES=false`.
- **Development:** `LOG_LEVEL=debug` and `LOG_DB_QUERIES=true` for console visibility of queries.

> **Note:** DB query visibility in production should rely on OpenTelemetry PG spans (sent to Tempo/collector), which are not affected by `LOG_LEVEL`. `LOG_DB_QUERIES` is intended for local debugging only — keeping it `false` in production avoids redundant query compilation and keeps sensitive query parameters out of application logs.

## JWT

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `JWT_SECRET` | string | — | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | number (seconds) | `86400` | JWT token expiration (default: 24 hours) |
| `UPLOAD_JWT_SECRET` | string | — | Secret key for signing upload JWT tokens |
| `UPLOAD_JWT_EXPIRES_IN` | number (seconds) | `300` | Upload JWT token expiration (default: 5 minutes) |


**Generate a secure secret:**
```bash
openssl rand -base64 32
```

## Encryption

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `CRYPTO_SECRET` | string | — | Secret key for encryption operations |

**Generate a secure secret:**
```bash
openssl rand -base64 24
```

## OpenTelemetry

The service honours the **standard OpenTelemetry environment variables**. Each signal's export pipeline is controlled independently, so you can run metrics-only, traces-only, log-correlation-only, or full telemetry.

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `OTEL_SDK_DISABLED` | boolean | `false` | Master switch. Set to `true` to skip SDK startup entirely (no metrics, no trace ids in logs, no response header). Recommended for local development without telemetry infrastructure |
| `OTEL_TRACES_EXPORTER` | string | `otlp` | Trace export pipeline. Comma-separated values from `otlp`, `console`. Set to `none` to discard spans (see log-correlation-only mode below) |
| `OTEL_TRACES_SAMPLER` | string | `always_on` | Trace recording sampler, honoured natively by the SDK. `always_off` makes spans non-recording (minimal overhead, `trace_id` still in logs). `parentbased_traceidratio` + `OTEL_TRACES_SAMPLER_ARG` stores a percentage of traces |
| `OTEL_METRICS_EXPORTER` | string | `otlp` | Metrics export pipeline. Comma-separated values from `otlp`, `console`. Set to `none` to disable metrics collection entirely |
| `OTEL_METRICS_EXPORT_INTERVAL` | number | `60000` | Metrics export interval in milliseconds (OTel standard default). Increase (e.g. `120000`) to further reduce push frequency and bandwidth |
| `OTEL_COLLECTOR_URL` | string | `http://localhost:4317` | OpenTelemetry Collector URL for metrics/traces export |

### Mode matrix

| Mode | Configuration | Traces sent? | Metrics sent? | `trace_id` in logs? |
| :--- | :--- | :--- | :--- | :--- |
| Full off | `OTEL_SDK_DISABLED=true` | — | — | No |
| Log correlation only | `OTEL_TRACES_EXPORTER=none` + `OTEL_METRICS_EXPORTER=none` | No | No | Yes |
| Metrics only | `OTEL_TRACES_EXPORTER=none` + `OTEL_METRICS_EXPORTER=otlp` | No | Yes | Yes |
| Traces only | `OTEL_TRACES_EXPORTER=otlp` + `OTEL_METRICS_EXPORTER=none` | Yes | No | Yes |
| Full | `OTEL_TRACES_EXPORTER=otlp` + `OTEL_METRICS_EXPORTER=otlp` | Yes | Yes | Yes |

> **Why `trace_id` stays in logs with traces off:** `OTEL_TRACES_EXPORTER=none` keeps the SDK running with a `NoopSpanProcessor` — spans are still created (so `trace_id`/`span_id` appear in logs and `traceparent` propagates) but are discarded and never exported. Pair it with `OTEL_TRACES_SAMPLER=always_off` to make those spans non-recording (no attribute/event capture), the cheapest way to keep log correlation. `OTEL_METRICS_EXPORTER=none` registers no metric readers, so no metrics are collected or exported.
> Trade-off: with traces not exported, log → trace navigation in Tempo returns nothing.

### Trace sampling patterns (enterprise)

Because `OTEL_TRACES_SAMPLER` is honoured natively, switch between these patterns **via environment variables only — no code changes, no redeploy**:

**Pattern 1 — Log correlation only (minimal overhead, no trace storage):**
```dotenv
OTEL_TRACES_EXPORTER=none
OTEL_TRACES_SAMPLER=always_off
```

**Pattern 2 — Sampled traces (debuggability):**
```dotenv
OTEL_TRACES_EXPORTER=otlp
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.01
```
Increase `OTEL_TRACES_SAMPLER_ARG` for more data (e.g. `0.1` = 10%). The typical enterprise progression is Pattern 1 by default, moving to Pattern 2 when live debugging requires trace data.

### Resource attributes

Resource attributes are applied automatically and merged with any `OTEL_RESOURCE_ATTRIBUTES` you set in `.env` (your env values take precedence over the defaults below):

- `service.name` — from `APP_NAME` (via `OTEL_SERVICE_NAME`)
- `deployment.environment.name` — from `APP_ENV` (defaults to `development`)
- `service.version` — hardcoded `v1.0.0` in `src/commons/otel/otel.ts` for now. When you need to distinguish deployments (e.g. canary, per-commit correlation), override it via env (e.g. `APP_VERSION=$(git rev-parse --short HEAD)`) or by bumping the constant.

### What is instrumented

Active auto-instrumentations (explicit whitelist via `getNodeAutoInstrumentations`):
- HTTP/Express (request spans, duration, count, error rates)
- NestJS core (controller/service method spans)
- PostgreSQL (query spans with SQL text; parameter values are **not** captured by default)
- Redis via ioredis (operation spans, duration, hit rates)
- `fetch`/undici (outbound HTTP propagation)
- Queue (job spans via `@JobContext()`, `traceparent` propagated through job metadata)
- Winston (log correlation: every log record carries `trace_id`, `span_id`, `trace_flags`)

All other auto-instrumentations (MongoDB, MySQL, Kafka, GraphQL, AWS SDK, etc.) are explicitly disabled to keep the SDK surface minimal.

> **DB query parameter values:** to include parameter values in PG spans, enable `enhancedDatabaseReporting: true` in `src/commons/otel/otel.ts`. It is off by default because values may contain sensitive data that would be persisted in the trace store. Re-enable only when you need that level of debugging detail.

### Trace context propagation

The service follows the **W3C Trace Context** standard:

- **Inbound/outbound HTTP:** `traceparent` header is automatically extracted and injected by the OTel HTTP instrumentation. When another instrumented service calls this API, the trace continues under the same `trace_id`.
- **Response header:** every response echoes `traceparent` (`00-<trace_id>-<span_id>-<flags>`) so callers can link the result back to their own trace.
- **Queues (BullMQ):** the producer injects both `traceparent` and `tracestate` into the job payload; the consumer's `@JobContext()` decorator extracts them and creates a child span — logs from the worker share the same `trace_id`. If the producer has no active span (e.g. called from a cron), it automatically creates a root `publish.queue` span so a trace always originates at enqueue time.
- **Cross-service note:** propagation through BullMQ is safe across processes/services because `traceparent`/`tracestate` are serialized as text inside the job payload (via Redis) — not in-memory pointers.

> **Running the worker as a separate service/process:** the consumer process must initialize the OTel SDK itself (`import './commons/otel'` in its entry point) and decorate its job handler with the same `@JobContext()` from `src/commons/decorators`. Without the SDK, `@JobContext()` produces a no-op span and `trace_id` will be missing from worker logs.

### Export

- **Metrics:** exported via OTLP gRPC to `OTEL_COLLECTOR_URL` (default `localhost:4317`) at the `OTEL_METRICS_EXPORT_INTERVAL` interval through a periodic reader.
- **Traces:** exported via OTLP gRPC to the **same `OTEL_COLLECTOR_URL`** using an explicit `OTLPTraceExporter` — no reliance on default endpoints.
- `trace_id` is consistent across HTTP logs, DB query spans, and queue worker logs — the single correlation key for log ↔ trace lookup.

> **Note:** both signals are explicitly routed to `OTEL_COLLECTOR_URL` (gRPC). Make sure your collector listens on the OTLP gRPC port (default `4317`) for both metrics and traces.

### Collector & backends

The recommended pipeline is **Grafana Alloy** as the single agent receiving OTLP from this service and forwarding each signal to its backend:

| Signal | Alloy forward | Backend |
| :--- | :--- | :--- |
| Traces | OTLP gRPC | Tempo |
| Metrics | Prometheus remote write | Prometheus |
| Logs | Loki push (via docker log discovery) | Loki |

- `OTEL_COLLECTOR_URL` must point to the Alloy service reachable from the app container (e.g. `http://grafana-alloy-container:4317` on the shared `infra-networks`), **not** `localhost`.
- Add **Tempo**, **Prometheus**, and **Loki** as data sources in Grafana.

### Recommended production values

Default (metrics + log correlation, no trace storage — Pattern 1):
```
OTEL_SDK_DISABLED=false
OTEL_TRACES_EXPORTER=none
OTEL_TRACES_SAMPLER=always_off
OTEL_METRICS_EXPORTER=otlp
OTEL_COLLECTOR_URL=http://grafana-alloy-container:4317
LOG_LEVEL=info
LOG_DB_QUERIES=false
```

For Pattern 2 (sampled traces in Tempo), swap the two trace lines for the **Pattern 2** block above.

## Quick Start

```bash
# 1. Copy the example env file
cp .env.example .env

# 2. Generate secure secrets
JWT_SECRET=$(openssl rand -base64 32)
UPLOAD_JWT_SECRET=$(openssl rand -base64 32)
CRYPTO_SECRET=$(openssl rand -base64 24)

# 3. Update .env with your values
# Set DATABASE_URL, REDIS_URL, JWT_SECRET, UPLOAD_JWT_SECRET, CRYPTO_SECRET
```
