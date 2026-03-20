const PluginBase = require('./basePlugin');

class MultiSourceCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'multi-source-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'Multi-source camera plugin with source switching';
    this.permissions = [
      'camera',
      'read',
      'network',
      'write'
    ];
    this.signature = this._generateSignature();
    
    this._activeSource = null;
    this._sources = new Map();
    this._captureInterval = null;
  }

  async _init() {
    try {
      if (!this.config.sources || !Array.isArray(this.config.sources)) {
        throw new Error('Camera sources configuration is required');
      }
      
      // Initialize all configured sources
      for (const sourceConfig of this.config.sources) {
        const source = await this._createSource(sourceConfig);
        this._sources.set(sourceConfig.name, source);
      }
      
      // Set default active source
      this._activeSource = this.config.defaultSource || this._sources.keys().next().value;
      
      this.logger.info('Multi-source camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Multi-source camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      if (this._sources.size === 0) {
        throw new Error('No camera sources configured');
      }
      
      // Start all sources
      for (const source of this._sources.values()) {
        await source.start();
      }
      
      this._setStarted(true);
      
      // Start capture interval
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this.emit('frameCaptured', frame);
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('Multi-source camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start multi-source camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      // Stop all sources
      for (const source of this._sources.values()) {
        await source.stop();
      }
      
      this._setStarted(false);
      this.logger.info('Multi-source camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop multi-source camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._activeSource) {
          reject(new Error('No active source selected'));
          return;
        }
        
        const activeSource = this._sources.get(this._activeSource);
        if (!activeSource) {
          reject(new Error(`Active source not found: ${this._activeSource}`));
          return;
        }
        
        activeSource.captureFrame().then(frame => {
          resolve({
            ...frame,
            source: this._activeSource,
            timestamp: Date.now()
          });
        }).catch(error => {
          reject(new Error(`Failed to capture frame from ${this._activeSource}: ${error.message}`));
        });
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'Multi-Source Camera',
      deviceId: 'multi-source-camera',
      activeSource: this._activeSource,
      sourceCount: this._sources.size,
      frameRate: this.config.frameRate || 30,
      type: 'Multi-Source',
      sources: Array.from(this._sources.keys())
    };
  }

  async _setConfig(config) {
    if (config.sources) {
      // Reinitialize sources
      for (const sourceConfig of config.sources) {
        const source = await this._createSource(sourceConfig);
        this._sources.set(sourceConfig.name, source);
      }
    }
    
    if (config.defaultSource) {
      this._activeSource = config.defaultSource;
    }
    
    if (config.frameRate) {
      // Frame rate adjustment handled by capture interval
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = setInterval(() => {
          this._captureFrame().then(frame => {
            this.emit('frameCaptured', frame);
          }).catch(error => {
            this.logger.error('Frame capture error: ' + error.message);
          });
        }, 1000 / config.frameRate);
      }
    }
    
    return Promise.resolve();
  }

  async switchSource(sourceName) {
    if (!this._sources.has(sourceName)) {
      throw new Error(`Source not found: ${sourceName}`);
    }
    
    this._activeSource = sourceName;
    this.logger.info(`Switched to source: ${sourceName}`);
    return Promise.resolve();
  }

  getSource(sourceName) {
    return this._sources.get(sourceName);
  }

  getSources() {
    return Array.from(this._sources.values());
  }

  _createSource(sourceConfig) {
    // This would create different types of camera sources based on config
    // For now, we'll return a mock source
    return {
      name: sourceConfig.name,
      start: () => Promise.resolve(),
      stop: () => Promise.resolve(),
      captureFrame: () => {
        return new Promise((resolve) => {
          resolve({
            data: new Uint8Array(1920 * 1080 * 3),
            width: 1920,
            height: 1080,
            timestamp: Date.now()
          });
        });
      }
    };
  }

  _generateSignature() {
    const pluginData = JSON.stringify({
      name: this.name,
      version: this.version,
      category: this.category,
      permissions: this.permissions.sort()
    });

    const crypto = require('crypto');
    return crypto.createHash('sha256')
      .update(pluginData)
      .digest('hex');
  }
}

module.exports = MultiSourceCameraPlugin;