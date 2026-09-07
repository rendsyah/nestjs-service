<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="200" alt="Nest Logo" /></a>
</p>

<p align="center">A high-performance <a href="http://nodejs.org" target="_blank">Node.js</a> API built with NestJS, Kysely, and PostgreSQL.</p>

<p align="center">
  <a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
  <a href="https://pnpm.io/" target="_blank"><img src="https://img.shields.io/badge/pnpm-%3E%3D10.12.0-orange.svg" alt="pnpm version" /></a>
  <a href="https://nodejs.org/" target="_blank"><img src="https://img.shields.io/badge/node-%3E%3D22.0.0-green.svg" alt="Node version" /></a>
</p>

---

# NestJS Service - Enterprise Backend Template

A robust and scalable backend template designed for modern enterprise applications. It integrates best-in-class tools for type-safety, validation, and performance, providing a standardized architecture for rapid service development.

## 🚀 Tech Stack

### Framework & Core
- **Framework:** [NestJS v11+](https://nestjs.com/) (Modular Architecture)
- **Validation:** [Zod](https://zod.dev) (via `nestjs-zod`)
- **Security:** [Argon2](https://github.com/ranisalt/node-argon2) (Hashing), [Helmet](https://helmetjs.github.io/) (Security Headers)
- **Documentation:** [Swagger/OpenAPI](https://swagger.io/)

### Database & State
- **Primary DB:** [PostgreSQL v16+](https://www.postgresql.org/)
- **Query Builder:** [Kysely](https://kysely.dev/) (Type-safe SQL)
- **Migrations:** [Kysely](https://kysely.dev/) (Native)
- **Queue:** [BullMQ](https://docs.bullmq.io/) (Redis-backed)
- **Caching:** [Redis](https://redis.io/) (via `@keyv/redis`)

### Tooling
- **Language:** TypeScript
- **Package Manager:** [pnpm v10+](https://pnpm.io/)
- **Testing:** Jest & Supertest
- **Deployment:** Docker, Docker Compose, Makefile
- **Git Hooks:** Husky, Lint-staged, Commitlint

## 🏗️ Architecture & Patterns

This project follows a **Feature-Based Module Pattern** ensuring high cohesion and low coupling.

### Key Principles
- **Type-Safe Queries:** Kysely provides end-to-end type safety from the database schema to the service layer.
- **Async Processing:** BullMQ handles heavy background tasks (e.g., File Processing).
- **Strict Validation:** Every request and response is validated using Zod DTOs.
- **Modular Design:** Features like RBAC (Roles/Permissions) are encapsulated in dedicated modules.

## 📂 Project Structure

```text
src/
├── commons/          # Shared utilities (decorators, guards, filters, interceptors)
├── datasources/      # DB connections, migrations, seeds, Kysely schemas
├── modules/          # Feature modules (auth, roles, users, etc.)
│   ├── auth/         # Authentication & JWT strategies
│   └── ...           # Other domain-specific modules
├── app.module.ts     # Root module
└── main.ts           # Application entry point
```

## 🛠️ Getting Started

### 1. Prerequisites
- **Node.js:** >= 22.0.0
- **pnpm:** >= 10.12.0
- **Services:** PostgreSQL & Redis (local or via Docker)

### 2. Environment Setup
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

**Key Environment Variables:**
- `DATABASE_URL`: PostgreSQL connection string.
- `REDIS_URL`: Redis connection string (default: `redis://127.0.0.1:6379`).
- `JWT_SECRET`: Generate with `openssl rand -base64 32`.
- `UPLOAD_JWT_SECRET`: Generate with `openssl rand -base64 32`.
- `CRYPTO_SECRET`: Generate with `openssl rand -base64 24`.

**Logging Configuration:**
- `LOG_LEVEL`: Log level (`debug`, `info`, `warn`, `error`). Default: `debug`. For production, use `info`.
- `LOG_DB_QUERIES`: Log database queries to console (debug level, **development only**). Default: `false`. ⚠️ Keep `false` in production — DB query visibility is provided by OpenTelemetry PG spans (Tempo), not application logs.

**OpenTelemetry Configuration:**
- `OTEL_SDK_DISABLED`: Disable the entire OpenTelemetry SDK. Default: `false`. Set to `true` for local development.
- `OTEL_TRACES_EXPORTER` / `OTEL_METRICS_EXPORTER`: Per-signal export pipelines (`otlp`, `console`; `none` to disable). Default: `otlp`. Set `OTEL_TRACES_EXPORTER=none` to keep `trace_id` in logs without storing traces.
- `OTEL_TRACES_SAMPLER`: Trace recording sampler, honoured natively by the SDK. Default: `always_on`. Recommended with `OTEL_TRACES_EXPORTER=none`: `always_off` (spans become non-recording → minimal overhead, `trace_id` still in logs). Use `parentbased_traceidratio` + `OTEL_TRACES_SAMPLER_ARG=0.01` to store 1% of traces in Tempo.
- `OTEL_COLLECTOR_URL`: OTLP gRPC collector URL for **metrics and traces** export. Default: `http://localhost:4317`. Both signals are explicitly routed here. In Docker, point it at the Grafana Alloy agent (e.g. `http://grafana-alloy-container:4317`), which forwards traces to Tempo and metrics to Prometheus.

**Observability (W3C Trace Context):**
- HTTP requests propagate traces via the standard `traceparent` header (auto-injected/extracted by OTel instrumentation).
- Every response echoes `traceparent` for end-to-end correlation across services.
- Queue jobs (BullMQ) carry `traceparent` in the payload so worker logs share the same `trace_id`.
- All logs include `trace_id`/`span_id`/`trace_flags` via Winston log correlation — one key to jump from logs to traces (Grafana/Tempo).

### 3. Installation
```bash
pnpm install
```

### 4. Database Initialization
```bash
pnpm run migration:run
pnpm run seed:run
pnpm run migration:prepare # Generate Kysely types
```

## 📜 Available Scripts

- `pnpm run start:dev`: Start development server with HMR.
- `pnpm run build`: Build the application for production.
- `pnpm run lint`: Run ESLint and check code quality.
- `pnpm run test`: Run unit tests with Jest.
- `pnpm run test:e2e`: Run end-to-end tests.
- `pnpm run migration:run`: Apply all pending migrations.
- `pnpm run migration:generate`: Create a new migration file.
- `pnpm run migration:prepare`: Generate Kysely TypeScript types from the database.
- `pnpm run seed:run`: Seed the database with initial data.

## 📚 Documentation

Detailed documentation for developers is available in the `/docs` directory:

- [Architecture](/docs/ARCHITECTURE.md) — Layered architecture, request lifecycle, API contracts, pagination, logging.
- [Configuration](/docs/CONFIGURATION.md) — Full environment variable reference with types and defaults.
- [Contributing Guide](/docs/CONTRIBUTING.md) — Branch naming, commit convention, PR process, testing.
- [Creating a Module](/docs/MODULE-CREATION.md) — Step-by-step guide to create a new feature module.
- [Deployment](/docs/DEPLOYMENT.md) — Docker build, Makefile commands, production setup.
- [RBAC System](/docs/RBAC.md) — Entity overview, access control flow, menu-permission mapping.

## 🐳 Deployment

The project is containerized using Docker and includes a `Makefile` for streamlined operations.

### Makefile Commands
- `make deploy IMAGE_TAG=latest REGISTRY_HOST=...`: Deploy the application by pulling from a registry.
- `make restart IMAGE_TAG=latest REGISTRY_HOST=...`: Restart the running containers.

---

## 📖 API Documentation

Interactive Swagger documentation is available at:
`http://localhost:8080/docs` (Ensure `APP_DOCS_ENABLED=true`)

---

## License

This project is [UNLICENSED](LICENSE).
