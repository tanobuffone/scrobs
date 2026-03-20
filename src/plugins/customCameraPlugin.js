const PluginBase = require('./basePlugin');

class CustomCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'custom-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'Custom camera source plugin with user-defined processing';
    this.permissions = [
      'camera',
      'read',
      'network',
      'write'
    ];
    this.signature = this._generateSignature();
    
    this._customProcessor = null;
    this._captureInterval = null;
  }

  async _init() {
    try {
      if (!this.config.processor) {
        throw new Error('Custom processor function is required');
      }
      
      this._customProcessor = this.config.processor;
      this.logger.info('Custom camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Custom camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      if (!this._customProcessor) {
        throw new Error('Custom processor not configured');
      }
      
      this._setStarted(true);
      
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this.emit('frameCaptured', frame);
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('Custom camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start custom camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      this._setStarted(false);
      this.logger.info('Custom camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop custom camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._customProcessor) {
          reject(new Error('Custom processor not available'));
          return;
        }

        this._customProcessor((frame) => {
          resolve(frame);
        }, (error) => {
          reject(new Error(`Custom processor error: ${error.message}`));
        });
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'Custom Camera',
      deviceId: 'custom-camera',
      processor: this.config.processor ? 'Custom' : 'None',
      frameRate: this.config.frameRate || 30,
      type: 'Custom'
    };
  }

  async _setConfig(config) {
    if (config.processor) {
      this._customProcessor = config.processor;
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

module.exports = CustomCameraPlugin;