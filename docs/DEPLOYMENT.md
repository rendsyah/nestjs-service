# Deployment

## Docker Setup

The project uses a **multi-stage Docker build** for a minimal production image.

### Build Stages

| Stage | Base | Purpose |
| :--- | :--- | :--- |
| `base` | `node:22-alpine` | Base image with `dumb-init` and pnpm |
| `builder` | `base` | Install all deps + build the app |
| `runtime-deps` | `base` | Install only production deps |
| `production` | `base` | Copy compiled output + runtime deps, set entrypoint |

### Building the Image

```bash
docker build -t nestjs-service:latest .
```

## Entrypoint Flow

The container runs `entrypoint.sh` on start, which executes in order:

1. **Migration** — `node dist/datasources/migration-runner.js latest`
2. **Seed** — `node dist/datasources/seed-runner.js init_rbac`
3. **App** — `node dist/main`

> **Note:** Seed only runs if the database is empty (checks for existing users).

## Environment Variables Required at Runtime

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis connection string |
| `JWT_SECRET` | Yes | JWT signing key |
| `UPLOAD_JWT_SECRET` | Yes | JWT signing key for uploads |
| `CRYPTO_SECRET` | Yes | Encryption key |
| `APP_PORT` | No | Defaults to `8080` |

See [CONFIGURATION.md](./CONFIGURATION.md) for the full reference.

## Docker Compose

```bash
# Start locally
docker compose up -d

# View logs
docker compose logs -f

# Stop
docker compose down
```

The compose file:
- Resolves the container name from the service name.
- Binds the API port to `127.0.0.1` for security.
- Reads environment from `.env` file.
- Mounts a shared `public/` volume for file uploads.
- Uses an external network `infra-networks` for inter-service communication.

## Makefile Commands

### Deploy (from Registry)
```bash
make deploy IMAGE_TAG=v1.0.0 REGISTRY_HOST=registry.example.com
```

This will:
1. Authenticate to the container registry.
2. Pull the specified image tag.
3. Recreate containers with `--no-build`.
4. Clean up unused images.
5. Log out from the registry.

### Restart
```bash
make restart IMAGE_TAG=v1.0.0 REGISTRY_HOST=registry.example.com
```

Restarts running containers without pulling a new image.

### Required Make Variables

| Variable | Purpose |
| :--- | :--- |
| `IMAGE_TAG` | Docker image tag to deploy (e.g., `v1.0.0`) |
| `REGISTRY_HOST` | Container registry hostname |
| `REGISTRY_USER` | Registry username (for deploy) |
| `REGISTRY_PASSWORD` | Registry password/token (for deploy) |

## Health Check

The Dockerfile includes a `HEALTHCHECK` that pings the health endpoint every 30 seconds:

```
GET /api/v1/health
```

## Production Considerations

- The container runs as a **non-root user** (`nodejs`) for security.
- `dumb-init` is used as PID 1 for proper signal forwarding.
- Logging is configured with **max 10MB per file, 3 rotated files**.
- Timezone is set to `Asia/Jakarta` by default — override via `TZ` environment variable.
