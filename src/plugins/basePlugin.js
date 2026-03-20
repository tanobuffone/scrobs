const PluginBase = {
  name: '',
  version: '1.0.0',
  category: 'camera',
  description: '',
  permissions: [
    'camera',
    'read',
    'network'
  ],
  signature: '',
  
  init(config) {
    if (!config) {
      throw new Error('Plugin configuration is required');
    }
    
    this.config = config;
    this.logger = config.logger || console;
    this.eventEmitter = config.eventEmitter;
    
    this.logger.info(`Initializing plugin: ${this.name}`);
    return this._init();
  },

  _init() {
    throw new Error('_init() method must be implemented by plugin');
  },

  start() {
    if (!this._isInitialized()) {
      throw new Error('Plugin must be initialized before starting');
    }
    
    this.logger.info(`Starting plugin: ${this.name}`);
    return this._start();
  },

  _start() {
    throw new Error('_start() method must be implemented by plugin');
  },

  stop() {
    if (!this._isInitialized()) {
      throw new Error('Plugin must be initialized before stopping');
    }
    
    this.logger.info(`Stopping plugin: ${this.name}`);
    return this._stop();
  },

  _stop() {
    throw new Error('_stop() method must be implemented by plugin');
  },

  captureFrame() {
    if (!this._isRunning()) {
      throw new Error('Plugin must be started before capturing frames');
    }
    
    return this._captureFrame();
  },

  _captureFrame() {
    throw new Error('_captureFrame() method must be implemented by plugin');
  },

  getDeviceInfo() {
    if (!this._isInitialized()) {
      throw new Error('Plugin must be initialized before getting device info');
    }
    
    return this._getDeviceInfo();
  },

  _getDeviceInfo() {
    throw new Error('_getDeviceInfo() method must be implemented by plugin');
  },

  setConfig(config) {
    if (!this._isInitialized()) {
      throw new Error('Plugin must be initialized before setting config');
    }
    
    this.config = { ...this.config, ...config };
    this.logger.info(`Updated config for plugin: ${this.name}`);
    return this._setConfig(config);
  },

  _setConfig(config) {
    throw new Error('_setConfig() method must be implemented by plugin');
  },

  getConfig() {
    if (!this._isInitialized()) {
      throw new Error('Plugin must be initialized before getting config');
    }
    
    return { ...this.config };
  },

  _isInitialized() {
    return this.config !== undefined;
  },

  _isRunning() {
    return this._isInitialized() && this._isStarted;
  },

  _setStarted(started) {
    this._isStarted = started;
  },

  on(event, listener) {
    if (!this.eventEmitter) {
      throw new Error('Event emitter not available');
    }
    
    this.eventEmitter.on(event, listener);
  },

  emit(event, ...args) {
    if (!this.eventEmitter) {
      throw new Error('Event emitter not available');
    }
    
    this.eventEmitter.emit(event, ...args);
  }
};

module.exports = PluginBase;