'use strict';
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const logger = require('../utils/logger');
const { PluginError } = require('../errors');

// ── Plugin lifecycle states ────────────────────────────────────────────────────
const PLUGIN_STATES = Object.freeze({
  UNLOADED:  'unloaded',
  LOADING:   'loading',
  LOADED:    'loaded',
  STARTING:  'starting',
  RUNNING:   'running',
  STOPPING:  'stopping',
  STOPPED:   'stopped',
  ERROR:     'error'
});

const ALLOWED_PERMISSIONS = new Set(['read', 'write', 'network', 'camera', 'metrics', 'events']);
const PLUGIN_TIMEOUT_MS = 10_000;

// ── Required plugin manifest keys ─────────────────────────────────────────────
const REQUIRED_MANIFEST = ['name', 'version', 'category', 'description', 'permissions'];

function validateManifest(plugin, filePath) {
  for (const key of REQUIRED_MANIFEST) {
    if (!Object.prototype.hasOwnProperty.call(plugin, key)) {
      throw new PluginError(`Missing required manifest key: ${key}`, path.basename(filePath));
    }
  }
  if (!/^[a-z][a-z0-9-_]{1,63}$/.test(plugin.name)) {
    throw new PluginError(`Invalid plugin name: "${plugin.name}" (use lowercase, hyphens allowed)`, plugin.name);
  }
  if (typeof plugin.version !== 'string' || !/^\d+\.\d+\.\d+/.test(plugin.version)) {
    throw new PluginError(`Invalid plugin version: "${plugin.version}" (use semver)`, plugin.name);
  }
  if (!Array.isArray(plugin.permissions)) {
    throw new PluginError('permissions must be an array', plugin.name);
  }
  for (const perm of plugin.permissions) {
    if (!ALLOWED_PERMISSIONS.has(perm)) {
      throw new PluginError(`Unknown permission: "${perm}" — allowed: ${[...ALLOWED_PERMISSIONS].join(', ')}`, plugin.name);
    }
  }
  if (typeof plugin.init !== 'function' && typeof plugin.start !== 'function') {
    throw new PluginError('Plugin must export at least init() or start()', plugin.name);
  }
}

function withTimeout(promise, ms, pluginName) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new PluginError(`Timeout after ${ms}ms`, pluginName)), ms)
    )
  ]);
}

// ── Plugin wrapper ────────────────────────────────────────────────────────────
class PluginInstance {
  constructor(manifest, filePath) {
    this.manifest = manifest;
    this.filePath = filePath;
    this.state = PLUGIN_STATES.LOADED;
    this.loadedAt = new Date().toISOString();
    this.startedAt = null;
    this.error = null;
  }

  get name()    { return this.manifest.name; }
  get version() { return this.manifest.version; }

  toJSON() {
    return {
      name:    this.name,
      version: this.version,
      category: this.manifest.category,
      description: this.manifest.description,
      permissions: this.manifest.permissions,
      state:   this.state,
      loadedAt: this.loadedAt,
      startedAt: this.startedAt,
      error: this.error
    };
  }
}

// ── Plugin Manager ────────────────────────────────────────────────────────────
class PluginManager extends EventEmitter {
  constructor({ blacklist = [] } = {}) {
    super();
    this._plugins = new Map();          // name → PluginInstance
    this._blacklist = new Set(blacklist);
  }

  // ── Load ─────────────────────────────────────────────────────────────────────
  async loadPlugin(filePath) {
    const absPath = path.resolve(filePath);
    let manifest;

    try {
      // Clear require cache to support hot-reload
      delete require.cache[absPath];
      manifest = require(absPath);
    } catch (err) {
      throw new PluginError(`Cannot require plugin: ${err.message}`, path.basename(filePath));
    }

    validateManifest(manifest, absPath);

    const { name } = manifest;

    if (this._blacklist.has(name)) {
      throw new PluginError(`Plugin "${name}" is blacklisted`, name);
    }

    const instance = new PluginInstance(manifest, absPath);
    instance.state = PLUGIN_STATES.LOADED;
    this._plugins.set(name, instance);

    logger.info('Plugin loaded', { name, version: instance.version, category: manifest.category });
    this.emit('pluginLoaded', instance.toJSON());
    return instance;
  }

  async loadDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
      logger.warn('Plugin directory not found', { dirPath });
      return;
    }
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.js'));
    for (const file of files) {
      try {
        await this.loadPlugin(path.join(dirPath, file));
      } catch (err) {
        logger.warn('Failed to load plugin', { file, error: err.message });
      }
    }
  }

  // ── Start ────────────────────────────────────────────────────────────────────
  async startPlugin(name, api = {}) {
    const instance = this._get(name);
    if (instance.state === PLUGIN_STATES.RUNNING) return;

    instance.state = PLUGIN_STATES.STARTING;
    try {
      if (typeof instance.manifest.init === 'function') {
        await withTimeout(Promise.resolve(instance.manifest.init(api)), PLUGIN_TIMEOUT_MS, name);
      }
      if (typeof instance.manifest.start === 'function') {
        await withTimeout(Promise.resolve(instance.manifest.start(api)), PLUGIN_TIMEOUT_MS, name);
      }
      instance.state = PLUGIN_STATES.RUNNING;
      instance.startedAt = new Date().toISOString();
      logger.info('Plugin started', { name });
      this.emit('pluginStarted', instance.toJSON());
    } catch (err) {
      instance.state = PLUGIN_STATES.ERROR;
      instance.error = err.message;
      logger.error('Plugin start failed', { name, error: err.message });
      this.emit('pluginError', { name, error: err.message });
      throw err;
    }
  }

  async startAll(api = {}) {
    for (const [name] of this._plugins) {
      try { await this.startPlugin(name, api); } catch { /* individual error already logged */ }
    }
  }

  // ── Stop ─────────────────────────────────────────────────────────────────────
  async stopPlugin(name) {
    const instance = this._get(name);
    if (instance.state === PLUGIN_STATES.STOPPED || instance.state === PLUGIN_STATES.LOADED) return;

    instance.state = PLUGIN_STATES.STOPPING;
    try {
      if (typeof instance.manifest.stop === 'function') {
        await withTimeout(Promise.resolve(instance.manifest.stop()), PLUGIN_TIMEOUT_MS, name);
      }
      instance.state = PLUGIN_STATES.STOPPED;
      logger.info('Plugin stopped', { name });
      this.emit('pluginStopped', instance.toJSON());
    } catch (err) {
      instance.state = PLUGIN_STATES.ERROR;
      instance.error = err.message;
      logger.error('Plugin stop failed', { name, error: err.message });
    }
  }

  async stopAll() {
    for (const [name] of this._plugins) {
      try { await this.stopPlugin(name); } catch {}
    }
  }

  // ── Unload ───────────────────────────────────────────────────────────────────
  async unloadPlugin(name) {
    const instance = this._get(name);
    if (instance.state === PLUGIN_STATES.RUNNING || instance.state === PLUGIN_STATES.STARTING) {
      await this.stopPlugin(name);
    }
    if (typeof instance.manifest.destroy === 'function') {
      await withTimeout(Promise.resolve(instance.manifest.destroy()), PLUGIN_TIMEOUT_MS, name).catch(() => {});
    }
    delete require.cache[instance.filePath];
    this._plugins.delete(name);
    logger.info('Plugin unloaded', { name });
    this.emit('pluginUnloaded', { name });
  }

  async reloadPlugin(name, api = {}) {
    const instance = this._get(name);
    const filePath = instance.filePath;
    await this.unloadPlugin(name);
    await this.loadPlugin(filePath);
    await this.startPlugin(name, api);
  }

  // ── Queries ──────────────────────────────────────────────────────────────────
  getPlugin(name)  { return this._plugins.get(name); }
  getAll()         { return [...this._plugins.values()].map(p => p.toJSON()); }
  getRunning()     { return [...this._plugins.values()].filter(p => p.state === PLUGIN_STATES.RUNNING).map(p => p.toJSON()); }
  hasPlugin(name)  { return this._plugins.has(name); }

  blacklist(name) {
    this._blacklist.add(name);
    logger.info('Plugin blacklisted', { name });
  }

  // ── Internal ─────────────────────────────────────────────────────────────────
  _get(name) {
    const instance = this._plugins.get(name);
    if (!instance) throw new PluginError(`Plugin not found: "${name}"`, name);
    return instance;
  }
}

module.exports = { PluginManager, PLUGIN_STATES };
