## Description

<!-- Briefly describe what this PR does and why -->

---

## Type of Change

- [ ] feat: New feature
- [ ] fix: Bug fix
- [ ] refactor: Code restructuring
- [ ] perf: Performance improvement
- [ ] test: Adding or fixing tests
- [ ] docs: Documentation only
- [ ] chore: Tooling, config, dependencies

---

## Architecture & Layers

- [ ] Controller contains zero business logic (delegates to service)
- [ ] Service properly orchestrates business logic
- [ ] No raw SQL strings — uses Kysely query builder
- [ ] All database operations use `executeTakeFirstOrThrow()` for single results

---

## Validation & DTOs

- [ ] Zod schema defined in `*.pipe.ts`
- [ ] DTO created via `createZodDto()`
- [ ] All response DTO fields have `@ApiProperty()` decorator

---

## Authorization

- [ ] Endpoints protected with `@Policy(RESOURCE.X, ACTION.Y)`
- [ ] New resources added to `src/commons/constants/permission.ts` (if applicable)

---

## Code Quality

- [ ] No `any` type — uses proper types or `unknown`
- [ ] No magic numbers — uses `TIME` constants for all durations
- [ ] All constant objects use `as const`
- [ ] No unused imports or variables
- [ ] No commented-out code

---

## Database Migration

- [ ] Migration file created in `src/datasources/migrations/`
- [ ] `up()` and `down()` functions properly implemented
- [ ] New types added to `src/datasources/databases/database.model.ts` (if applicable)

---

## Environment Variables

- [ ] No new environment variables added
- [ ] OR new variables documented in `.env.example`
- [ ] OR new variables added to `src/commons/config/`

---

## Testing

- [ ] Service spec file created with mocked dependencies
- [ ] `jest.clearAllMocks()` in `afterEach`
- [ ] Existing tests pass (`pnpm test`)

---

## Build & Lint

- [ ] `pnpm lint` passes (zero warnings)
- [ ] `pnpm build` passes

---

## Documentation

- [ ] New modules follow the structure in `/docs/MODULE-CREATION.md`
- [ ] Swagger docs are accessible and accurate
