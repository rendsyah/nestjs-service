# Creating a New Module

This guide walks you through creating a new feature module from scratch. We'll use a hypothetical `Payment` module as an example.

## Naming Conventions & Rules

Before creating a new module, ensure you understand and adhere to the enterprise-grade naming conventions below. These rules are **mandatory** and must be strictly followed by developers and AI to maintain codebase consistency.

### 1. Module & Folder Names (Mandatory Singular)

- Use the **singular** form for module, folder, and file names under `src/modules/`.
  - ✅ **Good:** `payment`, `user`, `role`, `menu-group`
  - ❌ **Bad:** `payments`, `users`, `roles`, `menu-groups`
- *Why?* To avoid English grammar confusion and maintain format consistency when using CLI/scaffolding.

### 2. Service & Controller Methods (Mandatory Suffix-less)

- Methods inside Service and Controller classes **must not** repeat the module or resource name (*stuttering*).
  - ✅ **Good:** `paymentService.create()`, `paymentService.getList()`, `paymentService.getDetail()`
  - ❌ **Bad:** `paymentService.createPayment()`, `paymentService.getListPayment()`, `paymentService.getDetailPayment()`
- Use the following standard CRUD method names to maintain consistency across all modules:
  - `getDetail` — Retrieve detailed information of a single record by ID/UUID.
  - `getOptions` — Retrieve minimal options (`id`, `code`, `name`) for dropdowns/select components.
  - `getList` — Retrieve a list of data (typically paginated).
  - `create` — Create new data.
  - `update` — Modify existing data.
  - `delete` — Remove data.

### 3. DTO, Schema (Pipes), & Response (Mandatory Singular + Suffix)

Since DTOs, Schemas, and Responses are imported globally across modules, they **must** include the specific entity name in **singular** form to prevent import name collisions.

**Validation Schema (*.pipe.ts):**

| Pattern | Example | Description |
|---------|---------|-------------|
| `Detail{Entity}Schema` | `DetailPaymentSchema` | UUID param for single record lookup |
| `List{Entity}Schema` | `ListPaymentSchema` | Pagination, search, filters |
| `Create{Entity}Schema` | `CreatePaymentSchema` | Body fields for creation |
| `Update{Entity}Schema` | `UpdatePaymentSchema` | Extends Create schema + status |

**Request DTO (dto/request.dto.ts):**

| Pattern | Example |
|---------|---------|
| `Detail{Entity}Dto` | `DetailPaymentDto` |
| `List{Entity}Dto` | `ListPaymentDto` |
| `Create{Entity}Dto` | `CreatePaymentDto` |
| `Update{Entity}Dto` | `UpdatePaymentDto` |

**Response DTO (dto/response.dto.ts):**

| Pattern | Example | Description |
|---------|---------|-------------|
| `Detail{Entity}Response` | `DetailPaymentResponse` | Full record detail |
| `{Entity}OptionsResponse` | `PaymentOptionsResponse` | Minimal {id, code, name} for dropdowns |
| `{Entity}Item` | `PaymentItem` | Individual row item used inside list response |
| `List{Entity}Response` | `ListPaymentResponse` | Wraps items array + pagination meta |

---

## Step 1: Generate Module Structure

Use the NestJS CLI to generate the module, controller, and service:

```bash
# Generate module (--no-spec skips the module spec file)
nest g mo modules/payment --no-spec

# Generate controller (skip spec, we will add it manually)
nest g co modules/payment --no-spec

# Generate service
nest g s modules/payment
```

This creates the three files and registers the module in `app.module.ts` automatically.

Then create the DTO directory:

```bash
mkdir -p src/modules/payment/dto
```

> **Note:** For module names, use **singular** form (e.g., `payment`, `user`, `role`).

---

## Step 2: Create Zod Schema (`payment.pipe.ts`)

Define validation schemas using Zod. Place this in `src/modules/payment/payment.pipe.ts`.

```typescript
import { z } from 'zod';

export const DetailPaymentSchema = z.object({
  id: z.string().uuid(),
});

export const ListPaymentSchema = z.object({
  page: z.preprocess((value) => Number(value), z.number().min(1)),
  limit: z.preprocess((value) => Number(value), z.number().min(1).max(100)),
  search: z.string().min(1).trim().optional(),
  status: z
    .preprocess((value) => Number(value), z.number().min(0).max(1))
    .optional(),
  orderBy: z.enum(['id', 'code', 'name', 'status', 'created_at']).optional(),
  sort: z.enum(['asc', 'desc']).optional(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
});

export const CreatePaymentSchema = z.object({
  code: z.string().min(1).max(25).toUpperCase(),
  name: z.string().min(1).max(50),
  amount: z.number().positive(),
  meta: z.record(z.unknown()).optional(),
});

export const UpdatePaymentSchema = CreatePaymentSchema.extend({
  status: z.number().min(0).max(1),
});
```

### Pipe Rules

- Export each schema separately (not a single object).
- Use `z.preprocess()` for query parameters (they come as strings).
- Use `z.object()` wrapping for body DTOs.

### Advanced Zod Patterns

| Pattern | Usage |
|---------|-------|
| `z.enum(['a', 'b'])` | Fixed set of values — ideal for `orderBy` columns or `sort` direction |
| `z.string().date()` | ISO date validation (`YYYY-MM-DD`) — perfect for date range filters |
| `z.record(z.unknown())` | Arbitrary JSON objects — for flexible `meta` / JSON fields |
| `.describe('text')` | Attach a Swagger description to the field |
| `.extend({ ... })` | Extend an existing schema — `Update{Entity}` extends `Create{Entity}` |
| `.toUpperCase()` / `.trim()` | Built-in string transformers that run before validation |

---

## Step 3: Create DTOs (`dto/`)

### `dto/request.dto.ts`

```typescript
import { createZodDto } from 'nestjs-zod';

import {
  CreatePaymentSchema,
  DetailPaymentSchema,
  ListPaymentSchema,
  UpdatePaymentSchema,
} from '../payment.pipe';

export class DetailPaymentDto extends createZodDto(DetailPaymentSchema) {}

export class ListPaymentDto extends createZodDto(ListPaymentSchema) {}

export class CreatePaymentDto extends createZodDto(CreatePaymentSchema) {}

export class UpdatePaymentDto extends createZodDto(UpdatePaymentSchema) {}
```

### `dto/response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponse } from 'src/commons/utils';
import { JsonValue } from 'src/datasources/databases';

export class DetailPaymentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  amount: number;

  @ApiProperty({ type: Object, nullable: true })
  meta: JsonValue | null;

  @ApiProperty()
  status: number;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class PaymentOptionsResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;
}

export class PaymentItem {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  status: number;

  @ApiProperty()
  status_text: string;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ListPaymentResponse extends PaginationResponse<PaymentItem> {
  @ApiProperty({ type: [PaymentItem] })
  items: PaymentItem[];
}
```

### `dto/index.ts`

```typescript
export * from './request.dto';
export * from './response.dto';
```

---

## Step 4: Create Service (`payment.service.ts`)

Inject `DB_CONNECTION` for database access and implement business logic.

```typescript
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Kysely, sql, SqlBool } from 'kysely';

import { UserClaims } from 'src/commons/decorators';
import { buildPaginationResponse, capitalizeWords, parsePagination } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import {
  CreatePaymentDto,
  DetailPaymentDto,
  DetailPaymentResponse,
  ListPaymentDto,
  ListPaymentResponse,
  PaymentOptionsResponse,
  UpdatePaymentDto,
} from './dto';

@Injectable()
export class PaymentService {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle get detail payment
   * @param dto
   * @returns
   */
  async getDetail(dto: DetailPaymentDto): Promise<DetailPaymentResponse> {
    return await this.db
      .selectFrom('payments')
      .select([
        'payments.uuid as id',
        'payments.code',
        'payments.name',
        'payments.amount',
        'payments.meta',
        'payments.status',
        'payments.created_at',
        'payments.updated_at',
      ])
      .where('payments.uuid', '=', dto.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Payment not found'));
  }

  /**
   * Handle get options payment
   * @returns
   */
  async getOptions(): Promise<PaymentOptionsResponse[]> {
    return await this.db
      .selectFrom('payments')
      .select(['uuid as id', 'code', 'name'])
      .where('status', '=', 1)
      .orderBy('id', 'asc')
      .execute();
  }

  /**
   * Handle get list payment
   * @param dto
   * @returns
   */
  async getList(dto: ListPaymentDto): Promise<ListPaymentResponse> {
    const pagination = parsePagination(dto);
    const {
      limit,
      skip,
      orderBy = 'payments.id',
      sort = 'desc',
      search,
      startDate,
      endDate,
    } = pagination;

    let baseQuery = this.db.selectFrom('payments');

    if (search) {
      baseQuery = baseQuery.where(({ or, eb }) =>
        or([
          eb('payments.code', 'ilike', `${search}%`),
          eb('payments.name', 'ilike', `${search}%`),
        ]),
      );
    }

    if (dto.status !== undefined) {
      baseQuery = baseQuery.where('payments.status', '=', dto.status);
    }

    if (startDate && endDate) {
      baseQuery = baseQuery.where(
        sql<SqlBool>`DATE("payments".created_at) BETWEEN ${startDate} AND ${endDate}`,
      );
    }

    const countQuery = baseQuery.select(this.db.fn.countAll().as('count'));
    const itemsQuery = baseQuery
      .select([
        'payments.uuid as id',
        'payments.code',
        'payments.name',
        'payments.amount',
        'payments.status',
        sql<string>`
          CASE
            WHEN "payments"."status" = 1 THEN 'Active'
            ELSE 'Inactive'
          END
        `.as('status_text'),
        'payments.created_at',
        'payments.updated_at',
      ])
      .orderBy(sql.ref(orderBy), sort)
      .offset(Number(skip))
      .limit(Number(limit));

    const [items, result] = await Promise.all([
      itemsQuery.execute(),
      countQuery.executeTakeFirst(),
    ]);

    return buildPaginationResponse(items, pagination, Number(result?.count || 0));
  }

  /**
   * Handle create payment
   * @param dto
   * @param user
   */
  async create(dto: CreatePaymentDto, user: UserClaims): Promise<void> {
    const existing = await this.db
      .selectFrom('payments')
      .select('id')
      .where(sql<SqlBool>`LOWER(code) = LOWER(${dto.code})`)
      .executeTakeFirst();

    if (existing) throw new BadRequestException('Payment code already exists');

    const formatName = capitalizeWords(dto.name);

    await this.db
      .insertInto('payments')
      .values({
        code: dto.code,
        name: formatName,
        amount: dto.amount,
        meta: dto.meta ? sql`${JSON.stringify(dto.meta)}::jsonb` : undefined,
        created_by: user.id,
      })
      .execute();
  }

  /**
   * Handle update payment
   * @param param
   * @param dto
   * @param user
   */
  async update(
    param: DetailPaymentDto,
    dto: UpdatePaymentDto,
    user: UserClaims,
  ): Promise<void> {
    const existing = await this.db
      .selectFrom('payments')
      .select(['id', 'code'])
      .where('uuid', '=', param.id)
      .executeTakeFirstOrThrow(() => new NotFoundException('Payment not found'));

    if (dto.code.toLowerCase() !== existing.code.toLowerCase()) {
      const duplicate = await this.db
        .selectFrom('payments')
        .select('id')
        .where(sql<SqlBool>`LOWER(code) = LOWER(${dto.code})`)
        .executeTakeFirst();

      if (duplicate) throw new BadRequestException('Payment code already exists');
    }

    const formatName = capitalizeWords(dto.name);

    await this.db
      .updateTable('payments')
      .set({
        code: dto.code,
        name: formatName,
        amount: dto.amount,
        status: dto.status,
        meta: dto.meta ? sql`${JSON.stringify(dto.meta)}::jsonb` : undefined,
        updated_by: user.id,
        updated_at: sql`now()`,
      })
      .where('uuid', '=', param.id)
      .execute();
  }
}
```

### JSDoc Convention

Every service method must have a JSDoc with the following format:

```typescript
/**
 * Handle {action} {entity}
 * @param {paramName}
 * @returns
 */
```

Rules:
- **Summary** — `Handle {action} {entity}` (lowercase). Action: `detail`, `list`, `options`, `create`, `update`.
- **`@param`** — one per method parameter, matching the signature.
- **`@returns`** — required for non-void methods.

### Key Patterns

- Use `executeTakeFirstOrThrow(() => new NotFoundException(...))` with a custom error factory for single-row lookups.
- Use `buildPaginationResponse()` from `src/commons/utils` for paginated results.
- Inject `UserClaims` when you need the authenticated user.
- Check for duplicates **before** insert/update and throw `BadRequestException`.
- Use `capitalizeWords()` from `src/commons/utils` to normalize name fields.

### Error Handling in Service

| Pattern | When to Use |
|---------|-------------|
| `executeTakeFirstOrThrow(() => new NotFoundException('...'))` | Record must exist (detail, update, delete) |
| `throw new BadRequestException('...')` | Business validation failure (duplicate code, invalid state) |
| Early return before write | Check conditions first, throw if violated, then proceed with mutation |

### Kysely SQL Helpers

Use these only when the Kysely query builder cannot express the operation cleanly:

| Helper | Usage |
|--------|-------|
| `sql<SqlBool>\`LOWER(col) = LOWER(${val})\`` | Case-insensitive comparison |
| `sql<SqlBool>\`DATE(col) BETWEEN ${a} AND ${b}\`` | Date range filter |
| `sql.ref('table.column')` | Dynamic column reference in `ORDER BY` |
| `sql\`${JSON.stringify(obj)}::jsonb\`` | Cast JavaScript object to PostgreSQL JSONB |
| `sql\`now()\`` | Current timestamp for `updated_at` |

> **Caution:** These should be exceptions, not the rule. If Kysely's builder supports the operation natively, use the builder.

---

## Step 5: Create Controller (`payment.controller.ts`)

Keep controllers thin — zero business logic.

```typescript
import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ACTION, RESOURCE } from 'src/commons/constants';
import { ApiContract, Policy, User, UserClaims } from 'src/commons/decorators';
import { JwtAuthGuard, PolicyGuard } from 'src/commons/guards';

import { PaymentService } from './payment.service';
import {
  CreatePaymentDto,
  DetailPaymentDto,
  DetailPaymentResponse,
  ListPaymentDto,
  ListPaymentResponse,
  PaymentOptionsResponse,
  UpdatePaymentDto,
} from './dto';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Payments')
@Controller({
  path: 'payments',
  version: '1',
})
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get('/detail/:id')
  @Policy(RESOURCE.PAYMENT, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Detail Payment' })
  @ApiContract({
    response: DetailPaymentResponse,
    status: HttpStatus.OK,
  })
  async getDetail(@Param() dto: DetailPaymentDto): Promise<DetailPaymentResponse> {
    return await this.paymentService.getDetail(dto);
  }

  @Get('/options')
  @Policy(RESOURCE.PAYMENT, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Options Payment' })
  @ApiContract({
    response: [PaymentOptionsResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getOptions(): Promise<PaymentOptionsResponse[]> {
    return this.paymentService.getOptions();
  }

  @Get('/list')
  @Policy(RESOURCE.PAYMENT, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get List Payment' })
  @ApiContract({
    response: ListPaymentResponse,
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getList(@Query() dto: ListPaymentDto): Promise<ListPaymentResponse> {
    return await this.paymentService.getList(dto);
  }

  @Post()
  @Policy(RESOURCE.PAYMENT, ACTION.CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Payment' })
  @ApiContract({
    response: null,
    status: HttpStatus.CREATED,
    withNotFound: false,
  })
  async create(@Body() dto: CreatePaymentDto, @User() user: UserClaims): Promise<void> {
    return await this.paymentService.create(dto, user);
  }

  @Patch('/:id')
  @Policy(RESOURCE.PAYMENT, ACTION.UPDATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Payment' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async update(
    @Param() param: DetailPaymentDto,
    @Body() dto: UpdatePaymentDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.paymentService.update(param, dto, user);
  }
}
```

### Controller Rules

- No business logic — delegate everything to the service.
- Use `@Policy(RESOURCE.X, ACTION.Y)` for authorization.
- Use `@ApiContract()` for Swagger documentation.
- Use `@User()` to inject the authenticated user.

### `@ApiContract` Response Types

| `response` value | Usage |
|------------------|-------|
| `ResponseClass` | Single object response (detail, list with pagination) |
| `[ResponseClass]` | Array response (options, multi-record without pagination) |
| `null` | No response body (create, update, delete) |

| `withNotFound` | Behavior |
|----------------|----------|
| `true` (default) | Includes 404 response in Swagger |
| `false` | Excludes 404 — use when the endpoint cannot return 404 |

---

## Step 6: Register Module (`payment.module.ts`)

```typescript
import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';

@Module({
  controllers: [PaymentController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
```

---

## Step 7: Create Service Spec (`payment.service.spec.ts`)

Write a basic unit test that validates the service and its dependencies are properly instantiated. Mock all injected dependencies:

```typescript
import { Test, TestingModule } from '@nestjs/testing';

import { DB_CONNECTION } from 'src/datasources/databases';

import { PaymentService } from './payment.service';

describe('PaymentService', () => {
  let service: PaymentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: DB_CONNECTION,
          useValue: {
            selectFrom: jest.fn(),
            insertInto: jest.fn(),
            updateTable: jest.fn(),
            deleteFrom: jest.fn(),
            fn: { countAll: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

### Key Points

- Mock `DB_CONNECTION` with the **actual Kysely methods** your service uses (`selectFrom`, `insertInto`, `updateTable`, `deleteFrom`), not a `db` wrapper property.
- Add `fn: { countAll: jest.fn() }` when your service uses `this.db.fn.countAll()`.
- Use `jest.fn()` for all mocked methods.
- Call `jest.clearAllMocks()` in `afterEach` to prevent test leakage.
- Keep the initial test simple — just verify the service compiles and dependencies are resolved.

---

## Step 8: Register in Root Module

If you used `nest g mo`, this is already done. Otherwise, add `PaymentModule` to the `imports` array in `src/app.module.ts`.

---

## Step 9: Add Permission Resource

Register the new resource key in `src/commons/constants/permission.ts`:

```typescript
export const RESOURCE = {
  // ... existing resources
  PAYMENT: 'payment',
} as const;
```

---

## Step 10: Create Migration & Seed (if needed)

### Migration Lifecycle

Migrations are managed by Kysely's built-in migrator. The workflow:

```bash
# 1. Generate a new migration file
pnpm run migration:generate

# 2. Edit the generated file in src/datasources/migrations/
```

A migration file exports `up()` and `down()` functions:

```typescript
import { Kysely, sql } from 'kysely';
import { DB } from 'src/datasources/databases';

export async function up(db: Kysely<DB>): Promise<void> {
  await db.schema
    .createTable('payments')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('uuid', 'uuid', (col) =>
      col.unique().notNull().defaultTo(sql`uuid_generate_v4()`),
    )
    .addColumn('code', 'varchar(25)', (col) => col.unique().notNull())
    .addColumn('name', 'varchar(50)', (col) => col.notNull())
    .addColumn('amount', sql`numeric(10,2)`, (col) => col.notNull())
    .addColumn('status', 'integer', (col) => col.notNull().defaultTo(1))
    .addColumn('meta', 'jsonb')
    .addColumn('created_by', 'integer')
    .addColumn('updated_by', 'integer')
    .addColumn('created_at', 'timestamp', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamp')
    .execute();
}

export async function down(db: Kysely<DB>): Promise<void> {
  await db.schema.dropTable('payments').ifExists().execute();
}
```

### Running Migrations

```bash
# Apply all pending migrations
pnpm run migration:run

# Rollback the last batch
pnpm run migration:rollback

# Generate TypeScript types from the database
pnpm run migration:prepare
```

### Migration Rules

- Always implement both `up()` and `down()`.
- Use `sql` helper for PostgreSQL-specific types (e.g., `uuid_generate_v4()`, `numeric`).
- After creating a new table, add the interface to `database.model.ts` and run `pnpm run migration:prepare` to regenerate types.
- Migrations are auto-applied on container startup via `entrypoint.sh`.

---

## Optional: Adding BullMQ Queue (if needed)

If your module needs background job processing, use BullMQ. Follow this pattern:

### 1. Define Constants

```typescript
// payment.constant.ts
export const PAYMENT_CONSTANTS = {
  QUEUE: {
    NAME: 'payment',
    JOB: 'payment.process.job',
    ATTEMPT: 3,
    BACKOFF_MS: 5 * TIME.SECOND_MS,
    REMOVE_ON_COMPLETE: true,
    FAILED: 'failed',
  },
} as const;
```

### 2. Register Queue in Module

```typescript
// payment.module.ts
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PaymentConsumer } from './payment.consumer';
import { PAYMENT_CONSTANTS } from './payment.constant';

@Module({
  imports: [
    BullModule.registerQueue({ name: PAYMENT_CONSTANTS.QUEUE.NAME }),
  ],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentConsumer],
})
export class PaymentModule {}
```

### 3. Add Job to Queue (Service)

```typescript
// payment.service.ts
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class PaymentService {
  constructor(
    @InjectQueue(PAYMENT_CONSTANTS.QUEUE.NAME)
    private readonly paymentQueue: Queue,
  ) {}

  async processPayment(dto: CreatePaymentDto) {
    await this.paymentQueue.add(PAYMENT_CONSTANTS.QUEUE.JOB, dto, {
      attempts: PAYMENT_CONSTANTS.QUEUE.ATTEMPT,
      backoff: PAYMENT_CONSTANTS.QUEUE.BACKOFF_MS,
      removeOnComplete: PAYMENT_CONSTANTS.QUEUE.REMOVE_ON_COMPLETE,
    });
  }
}
```

### 4. Process Jobs (Consumer)

```typescript
// payment.consumer.ts
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PAYMENT_CONSTANTS } from './payment.constant';

@Processor(PAYMENT_CONSTANTS.QUEUE.NAME)
export class PaymentConsumer extends WorkerHost {
  async process(job: Job): Promise<void> {
    // Process the job
    console.log('Payment: processing job', job.data);
  }

  @OnWorkerEvent(PAYMENT_CONSTANTS.QUEUE.FAILED)
  onFailed(job: Job) {
    console.error('Payment job failed:', job.id, job.failedReason);
  }
}
```

### Queue Pattern Summary

- **Constants file**: Queue name, job name, retry config.
- **Module registration**: `BullModule.registerQueue()`.
- **Service**: `@InjectQueue()` to add jobs.
- **Consumer**: `@Processor()` to process jobs.

---

## Module File Checklist

```
src/modules/payment/
├── dto/
│   ├── index.ts
│   ├── request.dto.ts
│   └── response.dto.ts
├── payment.constant.ts          # optional — only for BullMQ
├── payment.consumer.ts          # optional — only for BullMQ
├── payment.controller.ts
├── payment.module.ts
├── payment.pipe.ts
├── payment.service.ts
└── payment.service.spec.ts
```

---

## Common Pitfalls

- ❌ **Don't** put business logic in controllers.
- ❌ **Don't** write raw SQL strings.
- ❌ **Don't** use `any` type.
- ❌ **Don't** import from other module's DTOs directly (duplicate if needed).
- ✅ **Do** check `src/commons/` for existing utilities before adding new ones.
- ✅ **Do** add `@ApiProperty()` to every field in response DTOs.
