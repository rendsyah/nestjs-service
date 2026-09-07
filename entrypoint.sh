#!/bin/sh
set -e

# Run database migrations
node dist/datasources/migration-runner.js latest

# Run database seeding
node dist/datasources/seed-runner.js

# Start the application
exec node dist/main
