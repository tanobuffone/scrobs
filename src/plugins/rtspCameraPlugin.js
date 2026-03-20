const PluginBase = require('./basePlugin');

class RTSPCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'rtsp-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'RTSP camera source plugin';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._rtspUrl = null;
    this._videoElement = null;
    this._canvas = null;
    this._context = null;
    this._captureInterval = null;
  }

  async _init() {
    try {
      this._videoElement = document.createElement('video');
      this._canvas = document.createElement('canvas');
      this._context = this._canvas.getContext('2d');
      
      this.logger.info('RTSP camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`RTSP camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      if (!this.config.url) {
        throw new Error('RTSP URL is required');
      }
      
      this._rtspUrl = this.config.url;
      this._videoElement.src = this._rtspUrl;
      
      await new Promise((resolve, reject) => {
        this._videoElement.onloadedmetadata = () => resolve();
        this._videoElement.onerror = () => reject(new Error('Failed to load RTSP stream'));
      });
      
      this._videoElement.play();
      this._setStarted(true);
      
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this.emit('frameCaptured', frame);
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('RTSP camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start RTSP camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      if (this._videoElement) {
        this._videoElement.pause();
        this._videoElement.src = '';
      }
      
      this._setStarted(false);
      this.logger.info('RTSP camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop RTSP camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._videoElement || !this._videoElement.videoWidth) {
          reject(new Error('RTSP stream not ready'));
          return;
        }

        this._canvas.width = this._videoElement.videoWidth;
        this._canvas.height = this._videoElement.videoHeight;
        
        this._context.drawImage(this._videoElement, 0, 0);
        
        this._canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/jpeg', 0.8);
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'RTSP Camera',
      deviceId: 'rtsp-camera',
      url: this._rtspUrl,
      width: this._videoElement ? this._videoElement.videoWidth : 640,
      height: this._videoElement ? this._videoElement.videoHeight : 480,
      frameRate: this.config.frameRate || 30,
      type: 'RTSP'
    };
  }

  async _setConfig(config) {
    if (config.url) {
      this._rtspUrl = config.url;
      this._videoElement.src = this._rtspUrl;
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

module.exports = RTSPCameraPlugin;