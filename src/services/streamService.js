'use strict';
const { spawn } = require('child_process');
const EventEmitter = require('events');
const logger = require('../utils/logger');
const metricsProvider = require('../providers/metricsProvider');
const deviceDetector = require('../providers/deviceDetector');
const { StreamError, StreamConflictError, ValidationError } = require('../errors');
const { qualitySchema, cameraSchema, streamConfigSchema } = require('../schemas/streamSchemas');

// ── State machine ─────────────────────────────────────────────────────────────
const STATES = Object.freeze({
  STOPPED:  'stopped',
  STARTING: 'starting',
  RUNNING:  'running',
  STOPPING: 'stopping',
  ERROR:    'error'
});

const VALID_TRANSITIONS = {
  [STATES.STOPPED]:  [STATES.STARTING],
  [STATES.STARTING]: [STATES.RUNNING, STATES.ERROR, STATES.STOPPED],
  [STATES.RUNNING]:  [STATES.STOPPING, STATES.ERROR],
  [STATES.STOPPING]: [STATES.STOPPED, STATES.ERROR],
  [STATES.ERROR]:    [STATES.STOPPED, STATES.STARTING]
};

class StreamService extends EventEmitter {
  constructor({ configManager } = {}) {
    super();
    this._state = STATES.STOPPED;
    this._process = null;
    this._monitoringTimer = null;
    this._config = null;
    this._qualitySettings = {};
    this._cameraSettings = {};
    this._configManager = configManager || null;
    this._startTime = null;
    this._metrics = { cpu: 0, memory: 0, disk: 0 };
  }

  // ── State machine ────────────────────────────────────────────────────────────
  get state() { return this._state; }

  _transition(nextState, meta = {}) {
    const allowed = VALID_TRANSITIONS[this._state] || [];
    if (!allowed.includes(nextState)) {
      throw new StreamError(
        `Invalid state transition: ${this._state} → ${nextState}`,
        'STREAM_INVALID_TRANSITION'
      );
    }
    const prev = this._state;
    this._state = nextState;
    logger.info('Stream state transition', { from: prev, to: nextState, ...meta });
    this.emit('stateChange', { from: prev, to: nextState, ...meta });
  }

  // ── Init ─────────────────────────────────────────────────────────────────────
  async init() {
    try {
      if (this._configManager) {
        this._config = await this._configManager.get('stream');
        this._qualitySettings = this._config?.video?.primaryStream || {};
        this._cameraSettings  = this._config?.audio?.primaryAudio  || {};
        this._configManager.on?.('configUpdated', (updated) => {
          if (updated?.stream) {
            this._config = updated.stream;
            logger.info('StreamService config hot-reloaded');
          }
        });
      }
      logger.info('StreamService initialized');
    } catch (err) {
      logger.error('StreamService init failed', { error: err.message });
      // Non-fatal — continue without config
    }
    return this;
  }

  // ── Start / Stop / Restart ───────────────────────────────────────────────────
  async startStream() {
    if (this._state === STATES.RUNNING || this._state === STATES.STARTING) {
      throw new StreamConflictError(`Cannot start stream — current state: ${this._state}`);
    }

    this._transition(STATES.STARTING);
    try {
      const scrcpyPath = process.env.SCRCPY_PATH || 'scrcpy';
      const args = this._buildArgs();

      this._process = spawn(scrcpyPath, args, {
        stdio: ['ignore', 'pipe', 'pipe']
      });

      this._process.stdout.on('data', (d) => this._handleOutput(d.toString()));
      this._process.stderr.on('data', (d) => this._handleStderr(d.toString()));

      this._process.on('error', (err) => {
        logger.error('scrcpy spawn error', { error: err.message });
        this._handleProcessExit(-1);
      });

      this._process.on('close', (code) => {
        logger.info('scrcpy process closed', { exitCode: code });
        this._handleProcessExit(code);
      });

      this._startTime = Date.now();
      this._transition(STATES.RUNNING);
      this._startMonitoring();
      this.emit('streamStarted', { config: this._qualitySettings });
      logger.info('Stream started successfully');
      return { success: true, message: 'Stream started' };

    } catch (err) {
      this._transition(STATES.ERROR, { error: err.message });
      throw new StreamError(`Failed to start stream: ${err.message}`);
    }
  }

  async stopStream() {
    if (this._state !== STATES.RUNNING && this._state !== STATES.STARTING) {
      throw new StreamConflictError(`Cannot stop stream — current state: ${this._state}`);
    }

    this._transition(STATES.STOPPING);
    this._stopMonitoring();

    try {
      await this._killProcess();
      this._transition(STATES.STOPPED);
      this._startTime = null;
      this.emit('streamStopped', { reason: 'manual' });
      logger.info('Stream stopped successfully');
      return { success: true, message: 'Stream stopped' };
    } catch (err) {
      this._transition(STATES.ERROR, { error: err.message });
      throw new StreamError(`Failed to stop stream: ${err.message}`);
    }
  }

  async restartStream() {
    logger.info('Stream restart requested');
    if (this._state === STATES.RUNNING || this._state === STATES.STARTING) {
      await this.stopStream();
    }
    // Small delay to allow process cleanup
    await new Promise(r => setTimeout(r, 1500));
    return this.startStream();
  }

  // ── Process helpers ──────────────────────────────────────────────────────────
  _killProcess() {
    return new Promise((resolve, reject) => {
      if (!this._process || this._process.exitCode !== null) {
        return resolve();
      }
      const timeoutId = setTimeout(() => {
        try { this._process?.kill('SIGKILL'); } catch {}
        resolve();
      }, 5000);

      this._process.once('close', () => {
        clearTimeout(timeoutId);
        resolve();
      });
      try {
        this._process.kill('SIGTERM');
      } catch (err) {
        clearTimeout(timeoutId);
        reject(err);
      }
    });
  }

  _handleOutput(data) {
    if (data.includes('connected')) {
      this.emit('deviceConnected', { message: data.trim() });
    }
    if (data.includes('disconnected')) {
      this.emit('deviceDisconnected', { message: data.trim() });
    }
  }

  _handleStderr(data) {
    if (/error|fail/i.test(data)) {
      logger.warn('scrcpy stderr', { data: data.trim() });
      this.emit('streamWarning', { message: data.trim() });
    }
  }

  _handleProcessExit(code) {
    this._stopMonitoring();
    if (this._state === STATES.STOPPING || this._state === STATES.STOPPED) return;
    if (code === 0) {
      try { this._transition(STATES.STOPPED); } catch {}
      this.emit('streamStopped', { reason: 'process exited normally' });
    } else {
      try { this._transition(STATES.ERROR, { exitCode: code }); } catch {}
      this.emit('streamError', { error: `Process exited with code ${code}` });
    }
  }

  // ── Args builder ─────────────────────────────────────────────────────────────
  _buildArgs() {
    const args = [];
    const qs = this._qualitySettings;
    if (qs?.resolution) args.push('--max-size', String(qs.resolution.split('x')[0]));
    if (qs?.frameRate) args.push('--max-fps', String(qs.frameRate));
    if (qs?.bitrate)   args.push('--video-bit-rate', String(qs.bitrate));
    if (qs?.codec)     args.push('--video-codec', qs.codec);
    args.push('--stay-awake', '--turn-screen-off', '--no-control');
    return args;
  }

  // ── Monitoring ───────────────────────────────────────────────────────────────
  _startMonitoring() {
    const interval = this._config?.monitoring?.interval || 30_000;
    this._monitoringTimer = setInterval(() => this._collectMetrics(), interval);
  }

  _stopMonitoring() {
    if (this._monitoringTimer) {
      clearInterval(this._monitoringTimer);
      this._monitoringTimer = null;
    }
  }

  async _collectMetrics() {
    try {
      this._metrics = await metricsProvider.getAll();
      this._checkThresholds(this._metrics);
      this.emit('metrics', { metrics: this._metrics, timestamp: new Date().toISOString() });
    } catch (err) {
      logger.error('Metrics collection error', { error: err.message });
    }
  }

  _checkThresholds(metrics) {
    const t = this._config?.monitoring?.thresholds || { cpu: 90, memory: 90, disk: 90 };
    if (metrics.cpu?.usedPercent > t.cpu)
      this.emit('alert', { type: 'high-cpu', value: metrics.cpu.usedPercent });
    if (metrics.memory?.usedPercent > t.memory)
      this.emit('alert', { type: 'high-memory', value: metrics.memory.usedPercent });
    if (metrics.disk?.usedPercent > t.disk)
      this.emit('alert', { type: 'high-disk', value: metrics.disk.usedPercent });
  }

  // ── Settings updates ─────────────────────────────────────────────────────────
  async updateQualitySettings(newSettings) {
    const { error, value } = qualitySchema.validate(newSettings, { allowUnknown: false });
    if (error) throw new ValidationError('Invalid quality settings', error.details.map(d => d.message));
    this._qualitySettings = { ...this._qualitySettings, ...value };
    if (this._state === STATES.RUNNING) await this.restartStream();
    this.emit('qualityUpdated', { settings: this._qualitySettings });
    return { success: true, message: 'Quality settings updated' };
  }

  async updateCameraSettings(newSettings) {
    const { error, value } = cameraSchema.validate(newSettings, { allowUnknown: false });
    if (error) throw new ValidationError('Invalid camera settings', error.details.map(d => d.message));
    this._cameraSettings = { ...this._cameraSettings, ...value };
    if (this._state === STATES.RUNNING) await this.restartStream();
    this.emit('cameraUpdated', { settings: this._cameraSettings });
    return { success: true, message: 'Camera settings updated' };
  }

  // ── Queries ──────────────────────────────────────────────────────────────────
  getStreamStatus() {
    return {
      state: this._state,
      quality: this._qualitySettings,
      camera: this._cameraSettings,
      uptime: this._startTime ? Math.floor((Date.now() - this._startTime) / 1000) : 0,
      pid: this._process?.pid || null,
      timestamp: new Date().toISOString()
    };
  }

  async getSystemMetrics() {
    this._metrics = await metricsProvider.getAll();
    return this._metrics;
  }

  async getAvailableCameras()  { return deviceDetector.getAvailableCameras(); }
  async getAvailableScreens()  { return deviceDetector.getAvailableScreens(); }

  getStreamConfig()   { return this._config; }

  async updateStreamConfig(newConfig) {
    const { error, value } = streamConfigSchema.validate(newConfig, { allowUnknown: false, stripUnknown: true });
    if (error) throw new ValidationError('Invalid stream config', error.details.map(d => d.message));
    this._config = value;
    this._qualitySettings = value?.video?.primaryStream || this._qualitySettings;
    this._cameraSettings  = value?.audio?.primaryAudio  || this._cameraSettings;
    if (this._configManager?.setConfig) {
      await this._configManager.setConfig('stream', value);
    }
    this.emit('configUpdated', { config: value });
    return { success: true };
  }
}

// Singleton with lazy-init — call streamService.init() on startup
const streamService = new StreamService();
module.exports = streamService;
