# Architecture

## Layered Module Architecture

Each feature module follows a strict layered pattern:

```mermaid
graph TD
    Client[HTTP Client] --> Controller
    Controller --> Pipe[Zod Pipe / DTO]
    Pipe --> Service
    Service --> Datasource[Kysely / DB_CONNECTION]
    Datasource --> PostgreSQL

    subgraph Guards
        JwtAuthGuard[JwtAuthGuard]
        PolicyGuard[PolicyGuard]
    end

    Client --> Guards
    Guards --> Controller
```

### Layer Responsibilities

| Layer | Responsibility | Strict Rules |
| :--- | :--- | :--- |
| **Controller** | HTTP routing, Swagger decorators, `@ApiContract` | Zero business logic |
| **Pipe / DTO** | Zod schema validation, Swagger DTO generation via `createZodDto` | Validation only |
| **Service** | Business logic orchestration, database queries, cache operations | Inject all dependencies |
| **Datasource** | Kysely query builder, PostgreSQL connection via `DB_CONNECTION` | No raw SQL |

---

## Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant G as Guards
    participant P as Pipe
    participant Ctrl as Controller
    participant Svc as Service
    participant DB as PostgreSQL

    C->>G: HTTP Request + JWT Token
    G->>G: JwtAuthGuard validates token
    G->>G: PolicyGuard checks resource:action
    G->>P: Forward request
    P->>P: Zod schema validation
    P->>Ctrl: Validated DTO
    Ctrl->>Svc: Call service method
    Svc->>DB: Kysely query builder
    DB-->>Svc: Typed result
    Svc-->>Ctrl: Response DTO
    Ctrl-->>C: JSON response
```

---

## Module Dependency Graph

Modules are designed to be as independent as possible. Most modules only depend on `DatabaseModule` (for `DB_CONNECTION`) and `AppConfigModule` (for config). The only explicit NestJS module import is:

```mermaid
graph LR
    Auth[Auth Module] --> Notification[Notification Module]
```

---

## Key Design Decisions

### 1. Type-Safe Database Queries
All database access goes through **Kysely**, a type-safe SQL query builder. The database schema is auto-generated into TypeScript types (`database.model.ts`), giving full compile-time safety from schema to service layer.

- No raw SQL strings anywhere in the codebase.
- Single-row lookups must use `executeTakeFirstOrThrow()` to fail-fast when a record is missing.
- All queries use the typed `DB` interface injected via `DB_CONNECTION`.

### 2. Validation & Swagger via Zod
Every request payload is validated through a **Zod schema** defined in a `*.pipe.ts` file. The schema is then converted to a DTO class via `createZodDto()`, which simultaneously generates Swagger/OpenAPI documentation.

- One schema per operation (e.g., `CreateRoleSchema`, `ListRoleSchema`).
- No class-validator or custom validation decorators.
- Swagger docs are auto-generated from the Zod DTO, keeping the contract in sync with validation.

### 3. Feature-Based Modular Architecture
Each feature is encapsulated in its own module under `src/modules/`. A standard module contains:

```
module/
├── dto/                    # Request & response DTOs
│   ├── index.ts
│   ├── request.dto.ts
│   └── response.dto.ts
├── *.controller.ts         # HTTP routing only
├── *.module.ts             # NestJS module registration
├── *.pipe.ts               # Zod validation schemas
├── *.service.ts            # Business logic
└── *.service.spec.ts       # Unit tests
```

Modules are independently pluggable — see [MODULE-CREATION.md](./MODULE-CREATION.md) for a step-by-step guide.

### 4. RBAC Authorization
Access control is enforced at two levels:

1. **API level (PolicyGuard):** Every controller endpoint is decorated with `@Policy(RESOURCE.X, ACTION.Y)`. The guard checks whether the authenticated user's role has the required permission.
2. **Menu level:** Each menu links to a permission via `permission_id`. Header menus (`permission_id = NULL`) are always visible; leaf menus are visible only if the user has the linked permission through their assigned roles.

See [RBAC.md](./RBAC.md) for a complete walkthrough.

### 5. Centralized Error Handling & Response Format
Every response follows a consistent JSON envelope, enforced by two global interceptors:

- **TransformInterceptor:** Wraps success responses.
- **AllExceptionsFilter:** Catches all unhandled exceptions and maps them to a standard error shape.

Services must throw NestJS HTTP exceptions (`NotFoundException`, `BadRequestException`, etc.) — never raw `Error` objects.

#### Success Response
```json
{
  "success": true,
  "message": "Success",
  "data": { }
}
```

#### Error Response
```json
{
  "success": false,
  "message": "Role not found",
  "data": null,
  "errors": [],
  "trace_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

When a Zod validation error occurs, the `errors` array contains field-level details:
```json
{
  "success": false,
  "message": "Validation failed",
  "data": null,
  "errors": [
    { "field": "name", "message": "Required" }
  ],
  "trace_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

### 6. API Versioning Convention
All API endpoints are versioned via URI prefix. The global prefix is set in `main.ts`:

- **Base URL:** `/api/v1/{resource}`
- **Strategy:** URI versioning (`VersioningType.URI`)
- **Controller declaration:** `@Controller({ path: 'roles', version: '1' })`

```
/api/v1/roles/list
/api/v1/auth/login
/api/v1/users/detail/uuid
```

### 7. Pagination Response Format
All list endpoints return a standardized paginated response:

#### Request Query Parameters
| Param | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page (max 100) |
| `search` | string | - | Search keyword |
| `orderBy` | string | `id` | Sort column |
| `sort` | asc\|desc | `desc` | Sort direction |
| `startDate` | string (YYYY-MM-DD) | - | Date range start |
| `endDate` | string (YYYY-MM-DD) | - | Date range end |

#### Response Shape
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "items": [ ],
    "meta": {
      "page": 1,
      "total_data": 100,
      "total_pages": 10,
      "total_per_page": 10
    }
  }
}
```

#### Usage in Service
```typescript
const pagination = parsePagination(dto);
const { limit, skip } = pagination;

const items = await query.offset(skip).limit(limit).execute();
const count = await countQuery.executeTakeFirst();

return buildPaginationResponse(items, pagination, Number(count?.count || 0));
```

### 8. Logging Pattern
Logging uses `AppLoggerService` (wrapping Winston) with a context-based pattern:

```typescript
@Injectable()
export class SomeService {
  constructor(private readonly loggerService: AppLoggerService) {
    this.loggerService.setContext(SomeService.name);
  }

  async doSomething() {
    this.loggerService.info('Action completed', { userId: 123 });
    this.loggerService.error('Action failed', { error: 'timeout' });
  }
}
```

#### Log Levels
| Method | Level | When to Use |
| :--- | :--- | :--- |
| `info()` | info | Normal operation events |
| `warn()` | warn | Unexpected but non-critical situations |
| `error()` | error | Failures and exceptions |
| `debug()` | debug | Development-only details (suppressed in production) |

#### Auto-Scrubbing
The logger automatically redacts sensitive fields (`password`, `token`, `otp`, etc.) from log output to prevent credential leakage.

#### HTTP Request Logging
A global `LoggingInterceptor` logs every incoming request and its response time automatically — no manual logging needed for basic HTTP tracing.

### 9. Cache-Aside Strategy with Redis
Caching follows the **cache-aside** pattern: on a cache miss, the service queries the database, stores the result in Redis, and returns it. Subsequent requests hit the cache until it expires.

- All cache keys use a structured prefix pattern defined in `CACHE_STORE_KEY` (e.g., `rbac:role:{name}:permissions`).
- TTL values use the centralized `TIME` constants from `src/commons/constants/time.constant.ts`.
- Cache is explicitly invalidated when the underlying data changes (e.g., on role update).

---

## Directory Structure

```
src/
├── commons/                  # Shared code
│   ├── cache/                # Redis cache service
│   ├── config/               # Environment config (AppConfigService)
│   ├── constants/            # Global constants (permission, store, time)
│   ├── decorators/           # Custom decorators (User, Policy, ApiContract)
│   ├── filters/              # Exception filters
│   ├── guards/               # Auth guards (JwtAuthGuard, PolicyGuard)
│   ├── interceptors/         # Request interceptors (logging, timeout, transform)
│   ├── logger/               # Structured logger
│   ├── middlewares/          # Express middlewares (trace)
│   ├── utils/                # Utility functions (pagination, helpers)
│   └── zod/                  # Zod DTO helper
├── datasources/              # Database layer
│   ├── databases/            # Kysely connection, Pool provider, types
│   ├── migrations/           # Kysely migration files
│   └── seeds/                # Database seeders
├── modules/                  # Feature modules
│   ├── application/          # Application CRUD
│   ├── auth/                 # Authentication, JWT, OTP, reset password
│   ├── cron/                 # Scheduled cleanup jobs
│   ├── health/               # Health check endpoint
│   ├── menu-group/           # Menu group CRUD
│   ├── menu/                 # Menu CRUD
│   ├── notification/         # Queue-based notification dispatcher
│   ├── permission/           # Permission CRUD & policy checking
│   ├── role/                 # Role CRUD & assignment data
│   ├── upload/               # File upload with presigned URLs & processing
│   └── user/                 # User CRUD
├── app.module.ts
└── main.ts
```
