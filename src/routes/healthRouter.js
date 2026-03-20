'use strict';
/**
 * Health check router — replaces broken HealthRouter class.
 * Provides: /health (shallow), /health/ready (deep), /health/live (liveness), /health/metrics
 */
const router = require('express').Router();
const logger = require('../utils/logger');
const metricsProvider = require('../providers/metricsProvider');
const redisService = require('../services/redisService');

// ── Shallow — fast, no I/O ────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'scrobs',
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// ── Liveness — always 200 if process is alive ─────────────────────────────────
router.get('/live', (req, res) => {
  res.status(200).json({ alive: true, pid: process.pid, timestamp: new Date().toISOString() });
});

// ── Readiness — checks dependencies ──────────────────────────────────────────
router.get('/ready', async (req, res) => {
  const checks = {};
  let overallOk = true;

  // Redis check
  if (process.env.REDIS_ENABLED !== 'false') {
    const ok = redisService.isConnected;
    checks.redis = { status: ok ? 'ok' : 'error', info: redisService.healthInfo() };
    if (!ok) overallOk = false;
  } else {
    checks.redis = { status: 'disabled' };
  }

  // Memory check
  const mem = metricsProvider.getMemoryUsage();
  const memOk = mem.usedPercent < 95;
  checks.memory = { status: memOk ? 'ok' : 'warn', usedPercent: mem.usedPercent };
  if (!memOk) overallOk = false;

  res.status(overallOk ? 200 : 503).json({
    status: overallOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks
  });
});

// ── System metrics ────────────────────────────────────────────────────────────
router.get('/metrics', async (req, res, next) => {
  try {
    const metrics = await metricsProvider.getAll();
    res.status(200).json({
      success: true,
      data: {
        ...metrics,
        process: {
          pid: process.pid,
          memory: process.memoryUsage(),
          uptime: process.uptime(),
          nodeVersion: process.version
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
