# Contributing Guide

## Branch Naming Convention

Use the following prefixes for branch names:

| Prefix | Purpose |
| :--- | :--- |
| `feat/` | New feature (e.g., `feat/user-avatar-upload`) |
| `fix/` | Bug fix (e.g., `fix/otp-expiration-bug`) |
| `refactor/` | Code restructuring (e.g., `refactor/cache-service`) |
| `chore/` | Tooling, config, dependencies (e.g., `chore/update-deps`) |
| `docs/` | Documentation changes (e.g., `docs/architecture-diagram`) |

## Commit Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/) enforced by commitlint.

### Allowed Types

| Type | Usage |
| :--- | :--- |
| `feat` | A new feature |
| `fix` | A bug fix |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `perf` | Performance improvement |
| `test` | Adding or fixing tests |
| `docs` | Documentation only changes |
| `chore` | Build process, dependencies, tooling |
| `style` | Formatting, linting (no production code change) |

### Examples

```bash
feat: add getAssignments endpoint for role form
fix: handle null parent_id in menu tree builder
refactor: migrate magic numbers to TIME constants
docs: add RBAC flow documentation
chore: update eslint to v9
```

## Pull Request Process

### Before Submitting

1. **Run lint** — `pnpm lint` (must pass with zero warnings).
2. **Run build** — `pnpm build` (must compile without errors).
3. **Run tests** — `pnpm test` (ensure existing tests pass).
4. **Review your own diff** — check for:
   - No leaked secrets or API keys.
   - No commented-out code.
   - No `any` type usage.
   - No raw SQL strings.

### PR Checklist

A complete checklist is auto-filled when you open a PR via `.github/PULL_REQUEST_TEMPLATE.md`. It covers:

- Architecture & layers (zero logic in controllers, Kysely queries)
- Validation & DTOs (Zod schemas, `@ApiProperty()`)
- Authorization (`@Policy` guards)
- Code quality (`any`, magic numbers, `as const`)
- Database migration (if applicable)
- Environment variables (if applicable)
- Testing (spec files, mocks)
- Build & lint (must pass)

### Review Rules

- At least **one approval** required before merging.
- All conversations must be resolved.
- Squash merge preferred to keep history clean.

## Development Workflow

```bash
# 1. Create a feature branch
git checkout -b feat/my-feature

# 2. Make changes and commit
git add .
git commit -m "feat: add my awesome feature"

# 3. Push and create PR
git push origin feat/my-feature
```

## Testing Strategy

### Unit Tests

Every service must have a corresponding `*.service.spec.ts` file. Tests should:

- Verify the service is properly instantiated with all dependencies.
- Mock `DB_CONNECTION` with the Kysely methods the service uses (`selectFrom`, `insertInto`, `updateTable`, `deleteFrom`).
- Use `jest.clearAllMocks()` in `afterEach()` to prevent test leakage.

```bash
pnpm test          # Run all unit tests
pnpm test --watch  # Run in watch mode during development
```

### End-to-End Tests

E2E tests live in `test/` and test the full HTTP layer (Guards → Pipe → Controller → Service → Database).

```bash
pnpm run test:e2e
```

### Coverage

Jest is configured with a coverage threshold of 80%. Run coverage locally:

```bash
pnpm test -- --coverage
```

### Test Files Location

```
src/modules/payment/
├── payment.service.ts
└── payment.service.spec.ts    # Unit test

test/
└── app.e2e-spec.ts             # E2E test
```

## Git Hooks Setup

This project uses **Husky** with three git hooks that run automatically:

| Hook | Trigger | Runs |
| :--- | :--- | :--- |
| `commit-msg` | On commit | `commitlint` — validates conventional commit format |
| `pre-commit` | On commit | `lint-staged` — runs ESLint + Prettier on staged files |
| `pre-push` | On push | `npm run test` — runs all unit tests |

All hooks are pre-configured. If you need to modify them, edit the files in `.husky/`:

```
.husky/
├── commit-msg    # commitlint
├── pre-commit    # lint-staged
└── pre-push      # tests
```

## Code Style

- **TypeScript strict mode** — No `any`, prefer `unknown`.
- **Zod** for all validation — No class-validator or custom validation.
- **Kysely** for queries — No raw SQL, no ORM.
- **Constants** — Always use `as const`, import `TIME` from `src/commons/constants`.
- **Imports** — Group by: external → internal (`src/commons/`) → local (`./`).
