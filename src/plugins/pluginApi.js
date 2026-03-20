'use strict';
const logger = require('../utils/logger');
const metricsProvider = require('../providers/metricsProvider');

/**
 * Builds a sandboxed API object passed to each plugin.
 * Plugins only get access to what they declare in `permissions`.
 */
function buildPluginApi(pluginName, permissions, { streamService, redisService, eventEmitter } = {}) {
  const perms = new Set(permissions);
  const denyLog = (feature) =>
    logger.warn('Plugin permission denied', { plugin: pluginName, feature });

  const api = {
    // Always available
    logger: {
      info:  (msg, meta) => logger.info(`[plugin:${pluginName}] ${msg}`, meta),
      warn:  (msg, meta) => logger.warn(`[plugin:${pluginName}] ${msg}`, meta),
      error: (msg, meta) => logger.error(`[plugin:${pluginName}] ${msg}`, meta),
      debug: (msg, meta) => logger.debug(`[plugin:${pluginName}] ${msg}`, meta)
    }
  };

  // metrics permission
  if (perms.has('metrics')) {
    api.metrics = {
      getAll: () => metricsProvider.getAll(),
      getCpu: () => metricsProvider.getCpuUsage(),
      getMemory: () => metricsProvider.getMemoryUsage()
    };
  } else {
    api.metrics = { getAll: () => { denyLog('metrics'); return {}; } };
  }

  // events permission
  if (perms.has('events') && eventEmitter) {
    api.events = {
      on:   (evt, cb) => eventEmitter.on(evt, cb),
      off:  (evt, cb) => eventEmitter.off(evt, cb),
      emit: (evt, data) => {
        // Plugins can only emit namespaced events
        if (!evt.startsWith(`plugin:${pluginName}:`)) {
          denyLog(`emit non-namespaced event "${evt}"`);
          return;
        }
        eventEmitter.emit(evt, data);
      }
    };
  } else {
    api.events = { on: () => denyLog('events'), off: () => {}, emit: () => denyLog('events') };
  }

  // camera permission
  if (perms.has('camera') && streamService) {
    api.stream = {
      getStatus:  () => streamService.getStreamStatus(),
      getCameras: () => streamService.getAvailableCameras(),
      getScreens: () => streamService.getAvailableScreens()
    };
  } else {
    api.stream = { getStatus: () => denyLog('camera'), getCameras: () => denyLog('camera'), getScreens: () => denyLog('camera') };
  }

  // network/read/write — placeholder hooks for future sandboxing
  if (perms.has('network')) {
    api.network = { enabled: true };
  }

  return Object.freeze(api);
}

module.exports = { buildPluginApi };
