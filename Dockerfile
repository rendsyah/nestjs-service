# ====================================================
# BASE IMAGE WITH PNPM
# ====================================================
FROM node:22-alpine AS base

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Enable Corepack and activate the latest pnpm
RUN corepack enable && corepack prepare pnpm@10.12.0 --activate

# ====================================================
# STAGE 1: BUILDER STAGE
# ====================================================
FROM base AS builder
WORKDIR /vol/app

# Copy package files first for layer caching
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install all dependencies including devDependencies
RUN pnpm install --frozen-lockfile --ignore-scripts

# Copy application source code
COPY . .

# Build the application
RUN pnpm run build

# ====================================================
# STAGE 2: RUNTIME DEPENDENCIES STAGE
# ====================================================
FROM base AS runtime-deps
WORKDIR /vol/app

# Copy package manifest and lockfile
COPY package.json pnpm-lock.yaml ./

# Install only production dependencies
RUN pnpm install --prod --frozen-lockfile --ignore-scripts

# ====================================================
# STAGE 3: FINAL PRODUCTION IMAGE
# ====================================================
FROM base AS production
WORKDIR /vol/app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy compiled application and runtime dependencies
COPY --from=builder --chown=nodejs:nodejs /vol/app/dist ./dist
COPY --from=runtime-deps --chown=nodejs:nodejs /vol/app/node_modules ./node_modules

# Copy the entrypoint script and make it executable
COPY --chown=nodejs:nodejs entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/entrypoint.sh

# Switch to non-root user
USER nodejs

# Health check to verify service availability
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:${APP_PORT}/api/v1/health || exit 1

# Use dumb-init as PID 1 for proper signal handling
ENTRYPOINT ["dumb-init", "--"]
CMD ["entrypoint.sh"]
