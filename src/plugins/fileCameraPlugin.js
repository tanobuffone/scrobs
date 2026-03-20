const PluginBase = require('./basePlugin');

class FileCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'file-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'File-based camera source plugin';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._filePaths = [];
    this._currentFileIndex = 0;
    this._captureInterval = null;
  }

  async _init() {
    try {
      if (!this.config.filePaths || !Array.isArray(this.config.filePaths)) {
        throw new Error('File paths configuration is required');
      }
      
      this._filePaths = this.config.filePaths;
      this.logger.info(`File camera plugin initialized with ${this._filePaths.length} files`);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`File camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      if (this._filePaths.length === 0) {
        throw new Error('No files configured for file camera');
      }
      
      this._setStarted(true);
      
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this.emit('frameCaptured', frame);
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('File camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start file camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      this._setStarted(false);
      this.logger.info('File camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop file camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (this._filePaths.length === 0) {
          reject(new Error('No files available for capture'));
          return;
        }

        const filePath = this._filePaths[this._currentFileIndex % this._filePaths.length];
        this._currentFileIndex++;
        
        const fs = require('fs');
        const path = require('path');
        
        fs.readFile(filePath, (err, data) => {
          if (err) {
            reject(new Error(`Failed to read file: ${err.message}`));
            return;
          }
          
          resolve(data);
        });
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'File Camera',
      deviceId: 'file-camera',
      fileCount: this._filePaths.length,
      currentFileIndex: this._currentFileIndex,
      frameRate: this.config.frameRate || 30,
      type: 'File'
    };
  }

  async _setConfig(config) {
    if (config.filePaths) {
      this._filePaths = config.filePaths;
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

module.exports = FileCameraPlugin;