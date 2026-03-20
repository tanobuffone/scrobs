'use strict';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-long-enough-for-validation';
process.env.REDIS_ENABLED = 'false';

// Mock child_process so no real scrcpy is spawned
jest.mock('child_process', () => ({
  spawn: jest.fn(() => {
    const { EventEmitter } = require('events');
    const proc = new EventEmitter();
    proc.pid = 12345;
    proc.exitCode = null;
    proc.killed = false;
    proc.stdout = new EventEmitter();
    proc.stderr = new EventEmitter();
    proc.kill = jest.fn(() => {
      proc.killed = true;
      proc.exitCode = 0;
      setImmediate(() => proc.emit('close', 0));
    });
    return proc;
  }),
  execFile: jest.fn()
}));

const streamService = require('../../src/services/streamService');

// Reset internal state before each test
beforeEach(() => {
  streamService._state = 'stopped';
  streamService._process = null;
  streamService._startTime = null;
  streamService._config = {
    monitoring: { interval: 60000, thresholds: { cpu: 90, memory: 90, disk: 90 } }
  };
  streamService._qualitySettings = { resolution: '1920x1080', bitrate: 2000000, frameRate: 30 };
  streamService._cameraSettings  = {};
});

afterEach(() => {
  streamService._stopMonitoring();
});

describe('StreamService — state machine', () => {
  test('initial state is stopped', () => {
    expect(streamService.state).toBe('stopped');
  });

  test('startStream transitions to running', async () => {
    await streamService.startStream();
    expect(streamService.state).toBe('running');
  });

  test('startStream twice throws 409 conflict error', async () => {
    await streamService.startStream();
    await expect(streamService.startStream()).rejects.toMatchObject({ code: 'STREAM_CONFLICT', statusCode: 409 });
  });

  test('stopStream when stopped throws conflict error', async () => {
    await expect(streamService.stopStream()).rejects.toMatchObject({ code: 'STREAM_CONFLICT' });
  });

  test('stopStream after start transitions to stopped', async () => {
    await streamService.startStream();
    await streamService.stopStream();
    expect(streamService.state).toBe('stopped');
  });
});

describe('StreamService — getStreamStatus', () => {
  test('returns structured status object', () => {
    const status = streamService.getStreamStatus();
    expect(status).toHaveProperty('state');
    expect(status).toHaveProperty('quality');
    expect(status).toHaveProperty('uptime');
    expect(status).toHaveProperty('timestamp');
  });

  test('uptime is 0 when stopped', () => {
    expect(streamService.getStreamStatus().uptime).toBe(0);
  });
});

describe('StreamService — updateQualitySettings', () => {
  test('accepts valid quality settings', async () => {
    const result = await streamService.updateQualitySettings({ frameRate: 60 });
    expect(result.success).toBe(true);
    expect(streamService._qualitySettings.frameRate).toBe(60);
  });

  test('rejects invalid frameRate', async () => {
    await expect(streamService.updateQualitySettings({ frameRate: 999 }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
  });

  test('rejects invalid resolution format', async () => {
    await expect(streamService.updateQualitySettings({ resolution: 'bad' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('StreamService — updateCameraSettings', () => {
  test('accepts valid camera settings', async () => {
    const result = await streamService.updateCameraSettings({ deviceId: 'cam0', source: 'camera' });
    expect(result.success).toBe(true);
  });

  test('rejects invalid source', async () => {
    await expect(streamService.updateCameraSettings({ deviceId: 'cam0', source: 'invalid' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  test('requires deviceId', async () => {
    await expect(streamService.updateCameraSettings({ source: 'camera' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
