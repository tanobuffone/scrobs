'use strict';
const express = require('express');
const rateLimit = require('express-rate-limit');

const StreamController = require('../controllers/streamController');
const { validate }     = require('../middleware/validate');
const { qualitySchema, cameraSchema } = require('../schemas/streamSchemas');
const healthRouter = require('./healthRouter');

const router = express.Router();

// ── Rate limiter ──────────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '15', 10) * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMIT', message: 'Too many requests' } }
});

router.use(apiLimiter);

// ── Health (deep, liveness, readiness, metrics) ───────────────────────────────
router.use('/health', healthRouter);

// ── Stream management ─────────────────────────────────────────────────────────
router.get( '/stream/status',  StreamController.getStreamStatus);
router.post('/stream/start',   StreamController.startStream);
router.post('/stream/stop',    StreamController.stopStream);
router.post('/stream/restart', StreamController.restartStream);

// Validated routes
router.post('/stream/update-quality', validate(qualitySchema), StreamController.updateQualitySettings);
router.post('/stream/update-camera',  validate(cameraSchema),  StreamController.updateCameraSettings);

router.get('/stream/cameras', StreamController.getAvailableCameras);
router.get('/stream/screens', StreamController.getAvailableScreens);
router.get('/stream/metrics', StreamController.getStreamMetrics);

module.exports = router;
