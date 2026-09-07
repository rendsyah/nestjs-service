# 🚨 AI OPERATING RULES (MANDATORY)

NestJS Modular Architecture with Kysely, Zod & RBAC.

---

## ❗ Core Rules
- Follow NestJS module structure & reuse existing patterns.
- **Strictly NO `any` type.** Use proper types or `unknown`.
- Use **Kysely** for all database operations. **STRICTLY NO RAW SQL.**
- Use **Zod** for validation and `createZodDto` for DTOs/Swagger.
- Use Dependency Injection (`readonly` dependencies).

---

## 🏗️ Architecture Layers
- **Controller:** HTTP handling, routing, and `@ApiContract` ONLY. **Zero business logic.**
- **Service:** Orchestrates business logic and interactions.
- **Datasource:** Managed via `DB_CONNECTION` (Kysely).
- **Pipe/DTO:** Schema validation in `*.pipe.ts` and DTOs in `dto/`.

---

## 🧠 Decision Guide
- **Validation:** Define Zod schema in `*.pipe.ts` → Create DTO using `createZodDto`.
- **Business Logic:** Put it in `services/`.
- **Database Query:** Use Kysely `DB` types; use `executeTakeFirstOrThrow()` for single results.
- **Security:** Use `@Policy` and `@UseGuards(JwtAuthGuard, PolicyGuard)`.
- **Utilities:** Check `src/commons` before adding new libraries.

---

## 🛠️ Implementation Strategy (MANDATORY)
Before coding:
1. **Search:** Find similar implementations (e.g., check `users` or `roles` modules).
2. **Analyze:** Check existing Controller → Service → Kysely pattern.
3. **Read docs:** Check `/docs/` for architecture, RBAC, and module creation guides.
4. **Follow:** Use early returns and small, focused functions. Do NOT invent new patterns.

---

## ❌ Anti-Patterns
- Business logic leaked into controllers.
- Writing raw SQL strings.
- Throwing raw `Error` objects (Use NestJS Exceptions).
- Duplicating logic found in `commons/utils`.
- Using `any` to bypass TypeScript.
- Magic numbers for time durations (use `TIME` constants from `src/commons/constants/time.constant.ts`).
- Hardcoding `RESOURCE` or `ACTION` strings (import from `src/commons/constants/permission.ts`).
- Using `let` when `const` suffices.

---

## ✅ Pre-Output Checklist
- [ ] Matches NestJS modular structure & existing patterns.
- [ ] Zero business logic in controllers.
- [ ] All database operations use Kysely query builder.
- [ ] Proper Swagger documentation (`@ApiContract`, `@ApiOperation`).
- [ ] Code passes `pnpm lint` and `pnpm build`.

**Fix all violations before returning the code.**
