'use strict';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-long-enough-for-validation';
process.env.REDIS_ENABLED = 'false';

const request = require('supertest');

// Mock streamService to avoid real scrcpy/wmic calls
jest.mock('../../src/services/streamService', () => {
  const { EventEmitter } = require('events');
  const svc = new EventEmitter();
  svc._state = 'stopped';
  svc._config = null;
  svc._qualitySettings = {};
  svc._cameraSettings = {};
  svc.init = jest.fn().mockResolvedValue(svc);
  svc.getStreamStatus = jest.fn(() => ({
    state: 'stopped', quality: {}, camera: {}, uptime: 0, timestamp: new Date().toISOString()
  }));
  svc.startStream   = jest.fn().mockResolvedValue({ success: true, message: 'Stream started' });
  svc.stopStream    = jest.fn().mockResolvedValue({ success: true, message: 'Stream stopped' });
  svc.restartStream = jest.fn().mockResolvedValue({ success: true, message: 'Stream restarted' });
  svc.getSystemMetrics    = jest.fn().mockResolvedValue({ cpu: { usedPercent: 10 }, memory: { usedPercent: 40 } });
  svc.getAvailableCameras = jest.fn().mockResolvedValue([]);
  svc.getAvailableScreens = jest.fn().mockResolvedValue([]);
  svc.updateQualitySettings = jest.fn().mockResolvedValue({ success: true, message: 'Quality updated' });
  svc.updateCameraSettings  = jest.fn().mockResolvedValue({ success: true, message: 'Camera updated' });
  return svc;
});

const { app } = require('../../src/server');

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('uptime');
    expect(res.body).toHaveProperty('timestamp');
  });
});

describe('Stream API', () => {
  it('GET /api/stream/status returns stream status', async () => {
    const res = await request(app).get('/api/stream/status');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('state');
  });

  it('POST /api/stream/start returns success', async () => {
    const res = await request(app).post('/api/stream/start');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('POST /api/stream/stop returns success', async () => {
    const res = await request(app).post('/api/stream/stop');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/stream/metrics returns metrics', async () => {
    const res = await request(app).get('/api/stream/metrics');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/stream/cameras returns array', async () => {
    const res = await request(app).get('/api/stream/cameras');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('Quality settings validation', () => {
  it('POST /api/stream/update-quality — 400 for empty body', async () => {
    const res = await request(app).post('/api/stream/update-quality').send({});
    expect(res.status).toBe(400);
  });

  it('POST /api/stream/update-quality — 200 for valid payload', async () => {
    const res = await request(app)
      .post('/api/stream/update-quality')
      .send({ resolution: '1920x1080', bitrate: 2000000, frameRate: 30 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('404 handling', () => {
  it('returns 404 with NOT_FOUND code for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
