# Multi-stage Dockerfile for SCROBS
# ──────────────────────────────────────────────────────────────
# Stage 1: deps — install production node_modules
# ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ──────────────────────────────────────────────────────────────
# Stage 2: test — run tests before building final image
# ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS test

WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# Run tests; build fails if any test fails
RUN npm test -- --forceExit --no-coverage 2>&1

# ──────────────────────────────────────────────────────────────
# Stage 3: production
# ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS production

# Lightweight signal handler + curl for healthcheck
RUN apk add --no-cache dumb-init curl

# Non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S scrobs -u 1001 -G nodejs

WORKDIR /app

# Copy production deps from deps stage
COPY --from=deps --chown=scrobs:nodejs /app/node_modules ./node_modules

# Copy source (exclude devDependencies, tests, etc via .dockerignore)
COPY --chown=scrobs:nodejs . .

# Required runtime dirs
RUN mkdir -p logs config data && chown -R scrobs:nodejs logs config data

USER scrobs

EXPOSE 3000

# Health check via HTTP — doesn't need node script
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "src/server.js"]
