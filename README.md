<div align="center">

# SCROBS

**S**treaming **C**onfiguration & **R**emote **O**bservability **B**ackend **S**ystem

[![Tests](https://img.shields.io/badge/tests-51%20passing-brightgreen?style=flat-square)](./tests)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen?style=flat-square&logo=node.js)](https://nodejs.org)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-blue?style=flat-square)](.)
[![Docker](https://img.shields.io/badge/docker-ready-2496ED?style=flat-square&logo=docker)](./docker)
[![License](https://img.shields.io/badge/license-MIT-orange?style=flat-square)](./LICENSE)

*A cross-platform REST API for managing scrcpy streaming sessions, device configuration, and real-time system observability — with a plugin architecture and zero platform lock-in.*

</div>

---

## What is SCROBS?

SCROBS is a self-hosted backend that wraps [scrcpy](https://github.com/Genymobile/scrcpy) in a production-grade API layer. It gives you:

- **Remote control** of scrcpy streaming sessions via HTTP
- **Cross-platform device detection** (Android via ADB, cameras via V4L2/AVFoundation/WDM, screens via xrandr/Quartz/GDI)
- **Real-time system metrics** (CPU, memory, disk — no PowerShell, no wmic shell injection)
- **Plugin architecture** with a full lifecycle (load → start → stop → unload) and permission-scoped API sandbox
- **Structured observability** (Winston JSON logs, deep health/readiness/liveness endpoints)
- **Docker-ready** with multi-stage builds and dev/prod profiles

It is designed to be the server-side brain behind streaming dashboards, OBS control panels, or any system that needs to orchestrate Android device mirroring at scale.

---

## Features

| Category | Detail |
|---|---|
| **Stream control** | Start / stop / restart scrcpy with live quality & camera updates |
| **State machine** | `stopped → starting → running → stopping → error` with validated transitions |
| **Cross-platform metrics** | Node.js `os` module — works on Linux, macOS, Windows without wmic |
| **Device detection** | Cameras & screens detected natively per platform (v4l2 / system_profiler / wmic CSV) |
| **Plugin system** | Full lifecycle, per-plugin permission scopes, 10 s timeout per phase, blacklist support |
| **Input validation** | Joi schemas on every write endpoint, structured 400 responses |
| **Typed errors** | `AppError`, `ValidationError`, `StreamConflictError`, `PluginError` … |
| **Redis** | Optional caching layer with auto-reconnect; `REDIS_ENABLED=false` to disable |
| **Health checks** | `/health` (shallow), `/api/health/ready` (deep), `/api/health/live` (liveness probe) |
| **Structured logging** | Winston — colorized in dev, JSON in production, with request logger middleware |
| **Graceful shutdown** | SIGTERM / SIGINT handled, 30 s force-exit safety net |
| **Docker** | `deps → test → production` multi-stage, `node:20-alpine`, profiles `dev` / `prod` |
| **Security** | Helmet, CORS, JWT validation at startup, rate limiting, no shell injection in system calls |

---

## Quick Start

### Option A — Local (Node.js)

```bash
git clone https://github.com/tanobuffone/scrobs.git
cd scrobs
npm install
npm run setup      # generates .env with secure secrets
npm run dev        # auto-reload dev server
```

### Option B — Docker (dev)

```bash
git clone https://github.com/tanobuffone/scrobs.git
cd scrobs
npm run setup      # creates .env
npm run docker:dev # builds + starts with Redis
```

### Option C — Docker (production)

```bash
# Set required variables in .env first:
# JWT_SECRET, REDIS_PASSWORD, CORS_ORIGIN
npm run docker:prod
```

> First time? Always run `npm run setup` — it generates cryptographically secure secrets and checks your environment.

---

## CLI Reference

SCROBS ships a cross-platform Node.js CLI (`scripts/scrobs.js`) that works identically on Windows, Linux and macOS.

```
npm run setup          # Create .env, generate secrets, check prerequisites
npm start              # Start server (production)
npm run dev            # Start with auto-reload (nodemon)
npm test               # Run test suite with coverage
npm run test:unit      # Unit tests only
npm run test:integration  # Integration tests only
npm run health         # HTTP check against running server
npm run status         # Quick reachability probe
npm run docker:dev     # Docker stack — dev profile
npm run docker:prod    # Docker stack — prod profile
npm run docker:down    # Stop Docker stack
npm run docker:logs    # Tail container logs
```

On Windows you can also double-click `start.bat` or run `start.bat dev` from cmd/PowerShell.
On Linux/macOS: `./start.sh dev`.

---

## API Reference

Base URL: `http://localhost:3000`

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Shallow — always fast, no dependencies |
| `GET` | `/api/health` | Same as above (API alias) |
| `GET` | `/api/health/live` | Liveness probe (Kubernetes/Docker) |
| `GET` | `/api/health/ready` | Readiness — checks Redis, memory |
| `GET` | `/api/health/metrics` | Full system metrics (CPU, memory, disk, load) |

### Stream Control

| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/stream/status` | — | Current state, config, uptime |
| `POST` | `/api/stream/start` | — | Start scrcpy session |
| `POST` | `/api/stream/stop` | — | Stop session gracefully |
| `POST` | `/api/stream/restart` | — | Stop + start |
| `POST` | `/api/stream/update-quality` | `{resolution, bitrate, frameRate, codec}` | Update video settings |
| `POST` | `/api/stream/update-camera` | `{deviceId, source}` | Switch input device |
| `GET` | `/api/stream/cameras` | — | Detected camera devices |
| `GET` | `/api/stream/screens` | — | Detected screen outputs |
| `GET` | `/api/stream/metrics` | — | Live system metrics |

#### Stream states

```
stopped ──► starting ──► running ──► stopping ──► stopped
                │              │
                ▼              ▼
              error          error ──► stopped
```

#### Quality settings body

```json
{
  "resolution": "1920x1080",
  "bitrate": 2000000,
  "frameRate": 30,
  "codec": "h264"
}
```

#### Error response format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "frameRate", "message": "frameRate must be ≤ 60" }]
  },
  "timestamp": "2026-03-20T14:00:00.000Z",
  "path": "/api/stream/update-quality"
}
```

---

## Architecture

```
scrobs/
├── src/
│   ├── server.js              # Express app, startup validation, graceful shutdown
│   ├── routes/
│   │   ├── api.js             # Rate limiter, versioned routes
│   │   └── healthRouter.js    # /health, /live, /ready, /metrics
│   ├── controllers/
│   │   └── streamController.js
│   ├── services/
│   │   ├── streamService.js   # State machine + scrcpy lifecycle
│   │   └── redisService.js    # Redis with auto-reconnect
│   ├── providers/
│   │   ├── metricsProvider.js # Cross-platform CPU/mem/disk (os module)
│   │   └── deviceDetector.js  # Cross-platform camera/screen detection
│   ├── plugins/
│   │   ├── pluginManager.js   # Full lifecycle + blacklist
│   │   └── pluginApi.js       # Permission-scoped sandbox API
│   ├── middleware/
│   │   ├── errorHandler.js    # Typed errors, structured responses
│   │   ├── validate.js        # Joi validation middleware
│   │   └── security.js        # JWT, rate limiting, WebSocket auth
│   ├── schemas/
│   │   └── streamSchemas.js   # Joi schemas for all write endpoints
│   ├── errors/
│   │   └── index.js           # AppError hierarchy
│   └── utils/
│       └── logger.js          # Winston (JSON prod, colorized dev)
├── tests/
│   ├── unit/                  # Errors, metrics, plugins, stream, middleware
│   └── integration/           # Full API with supertest
├── scripts/
│   └── scrobs.js              # Cross-platform CLI
├── docker/
│   └── Dockerfile             # Multi-stage: deps → test → production
├── docker-compose.yml         # Profiles: dev / prod
├── start.sh                   # Linux/macOS launcher
└── start.bat                  # Windows launcher
```

---

## Plugin Development

A plugin is a plain Node.js module that exports a manifest:

```js
// plugins/my-plugin.js
module.exports = {
  name: 'my-plugin',        // lowercase, hyphens allowed
  version: '1.0.0',
  category: 'monitoring',
  description: 'Does something useful',
  permissions: ['metrics', 'events'],

  async init(api) {
    api.logger.info('Plugin initializing');
  },

  async start(api) {
    const metrics = await api.metrics.getAll();
    api.logger.info('Started', { cpu: metrics.cpu.usedPercent });
  },

  async stop() {
    // cleanup
  }
};
```

Permissions gate access to the sandbox API:

| Permission | Grants access to |
|---|---|
| `metrics` | `api.metrics.getAll/getCpu/getMemory` |
| `events` | `api.events.on/off/emit` (namespaced to plugin) |
| `camera` | `api.stream.getStatus/getCameras/getScreens` |
| `network` | Opt-in marker for future HTTP sandboxing |
| `read` / `write` | Opt-in markers for future FS sandboxing |

---

## Configuration

Copy `.env.example` to `.env` (or run `npm run setup`) and adjust:

```env
NODE_ENV=development
PORT=3000

# Security — generate with: openssl rand -base64 48
JWT_SECRET=<auto-generated by setup>
ENCRYPTION_KEY=<auto-generated by setup>

# Redis (set REDIS_ENABLED=false to run without Redis)
REDIS_ENABLED=true
REDIS_URL=redis://localhost:6379

# Logging
LOG_LEVEL=info          # error | warn | info | debug

# CORS
CORS_ORIGIN=https://yourdomain.com   # comma-separated, or * for dev

# Rate limiting
RATE_LIMIT_WINDOW=15    # minutes
RATE_LIMIT_MAX=100      # requests per window

# scrcpy (optional — defaults to PATH)
SCRCPY_PATH=/usr/local/bin/scrcpy
```

---

## Requirements

| Tool | Required | Notes |
|---|---|---|
| Node.js ≥ 18 | Yes | LTS 20 recommended |
| scrcpy | For streaming | [Install guide](https://github.com/Genymobile/scrcpy#get-the-app) |
| ADB | For Android devices | Usually bundled with scrcpy |
| Redis | Optional | Set `REDIS_ENABLED=false` to skip |
| Docker | For containerized deploy | Docker Desktop on Windows/Mac |

---

## Contributing

1. Fork the repo
2. `npm run setup` to create your `.env`
3. `npm run dev` to start with auto-reload
4. Make your changes — keep them focused and minimal
5. `npm test` — all 51 tests must pass
6. Open a PR with a clear description

Please keep PRs focused. Bug fixes don't need refactors. New features should include tests.

---

## License

MIT © [tanobuffone](https://github.com/tanobuffone)
