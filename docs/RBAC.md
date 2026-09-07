# Role-Based Access Control (RBAC)

This document explains the RBAC entities and their interactions.

## Entity Overview

```mermaid
erDiagram
    Users ||--o{ UserRoles : has
    Roles ||--o{ UserRoles : assigned_to
    Roles ||--o{ RolePermissions : has
    Permissions ||--o{ RolePermissions : assigned_to
    MenuGroups ||--o{ Menus : groups
    Menus ||--o{ Menus : parent_child
    Permissions ||--o{ Menus : determines_visibility

    Roles {
        int id PK
        string name
        string description
        int status
        boolean is_show
        boolean is_system
    }
    Users {
        int id PK
        string username
        string name
        string email
        int status
    }
    Permissions {
        int id PK
        string key UK
        string name
        string resource
        string action
    }
    Menus {
        int id PK
        int menu_group_id FK
        int permission_id FK
        int parent_id FK
        string name
        string path
        int level
        int sort
    }
    MenuGroups {
        int id PK
        string name
        int sort
    }
    UserRoles {
        int user_id PK, FK
        int role_id PK, FK
    }
    RolePermissions {
        int role_id PK, FK
        int permission_id PK, FK
    }
```

## Entity Definitions

### `roles`
The core identity for access control. Each role groups API permissions. Roles can be marked as `is_system` (non-deletable) or `is_show` (visible in UI dropdowns).

### `users`
User accounts. Users are assigned one or more roles via `user_roles`.

### `permissions`
API-level access rights defined by `resource.action` format (e.g., `role.read`, `user.create`). Each permission belongs to a `resource` (domain) and has an `action` (view, read, create, update, delete, export).

### `menus`
Navigation items displayed in the sidebar. Menus are hierarchical (parent-child via `parent_id`) and grouped by `menu_groups`. Each menu optionally links to a single permission via `permission_id` — this determines **sidebar visibility** for the user.

### `menu_groups`
Logical grouping of menus in the sidebar (e.g., "General", "System Configuration", "Settings").

### `user_roles`
Junction table linking users to roles.

### `role_permissions`
Junction table linking roles to permissions. Determines **API access** for a given role.

## Menu Visibility Rule

Menu visibility is controlled by the `menus.permission_id` field:

- **Header menus** (`permission_id = NULL`): Always visible. These are structural groupings with no associated page.
- **Leaf/single menus** (`permission_id` set): Visible only if the user has the linked permission through any of their assigned roles.

The `getUserTree` query uses `LEFT JOIN` on the permission chain and filters:
```sql
WHERE users.id = :userId OR menus.permission_id IS NULL
```

Empty groups (no visible children) are filtered out from the response.

## Access Control Flow

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend API
    participant Cache as Redis Cache
    participant DB as PostgreSQL

    FE->>BE: Request with JWT token
    BE->>BE: JwtAuthGuard validates token
    BE->>BE: Extract user roles from token

    BE->>Cache: Check cached permissions for role
    alt Cache hit
        Cache-->>BE: Return cached permission keys
    else Cache miss
        BE->>DB: Query role_permissions
        DB-->>BE: Permission keys
        BE->>Cache: Store for TTL (24h)
    end

    BE->>BE: PolicyGuard checks resource:action
    BE-->>FE: 200 OK or 403 Forbidden

    Note over FE,BE: After auth, FE calls GET /users/resource
    FE->>BE: Request user resource (profile + menus + permissions)
    BE->>DB: Query menus with permission chain (LEFT JOIN)
    DB-->>BE: Filtered menu tree
    BE->>DB: Query user permission keys
    DB-->>BE: Permission key list
    BE-->>FE: { user, menus, permissions }
```

## Policy Guard

All controller endpoints are protected by `@Policy(RESOURCE.X, ACTION.Y)`:

```typescript
@Get('/list')
@Policy(RESOURCE.USER, ACTION.READ)
```

This decorator triggers `PolicyGuard`, which:
1. Extracts the user's role from the JWT.
2. Retrieves the role's permission keys (cached in Redis).
3. Checks if the required `resource.action` exists in the user's permissions.
4. Returns `403 Forbidden` if not authorized.

## Permission Key Format

Permissions follow the `{resource}.{action}` convention:

| Resource | Actions |
|----------|---------|
| `dashboard` | `view`, `read` |
| `menu-group` | `view`, `read`, `create`, `update`, `delete` |
| `menu` | `view`, `read`, `create`, `update`, `delete` |
| `permission` | `view`, `read`, `create`, `update`, `delete` |
| `role` | `view`, `read`, `create`, `update`, `delete` |
| `user` | `view`, `read`, `create`, `update`, `delete`, `export` |

## Caching Strategy

- **Permission per role** — cached in Redis with key pattern `rbac:role:{name}:permissions`.
- **TTL** — 24 hours (`PERMISSION_CONSTANTS.CACHE_TTL_MS`).
- **Cache invalidation** — on role update, the cache entry is deleted and re-fetched on next request.
