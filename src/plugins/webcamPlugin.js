const PluginBase = require('./basePlugin');

class WebcamPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'webcam';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'Webcam camera source plugin';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._videoStream = null;
    this._canvas = null;
    this._context = null;
  }

  _init() {
    return new Promise((resolve, reject) => {
      try {
        const video = document.createElement('video');
        this._videoStream = video;
        
        navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: false 
        })
        .then(stream => {
          video.srcObject = stream;
          video.play();
          
          this._canvas = document.createElement('canvas');
          this._context = this._canvas.getContext('2d');
          
          resolve();
        })
        .catch(error => {
          reject(new Error(`Failed to access webcam: ${error.message}`));
        });
      } catch (error) {
        reject(new Error(`Webcam initialization failed: ${error.message}`));
      }
    });
  }

  _start() {
    return new Promise((resolve, reject) => {
      try {
        this._videoStream.play();
        this._setStarted(true);
        resolve();
      } catch (error) {
        reject(new Error(`Failed to start webcam: ${error.message}`));
      }
    });
  }

  _stop() {
    return new Promise((resolve, reject) => {
      try {
        if (this._videoStream && this._videoStream.srcObject) {
          this._videoStream.srcObject.getTracks().forEach(track => track.stop());
          this._videoStream.srcObject = null;
        }
        
        this._setStarted(false);
        resolve();
      } catch (error) {
        reject(new Error(`Failed to stop webcam: ${error.message}`));
      }
    });
  }

  _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._videoStream || !this._videoStream.videoWidth) {
          reject(new Error('Webcam not ready for frame capture'));
          return;
        }

        this._canvas.width = this._videoStream.videoWidth;
        this._canvas.height = this._videoStream.videoHeight;
        
        this._context.drawImage(this._videoStream, 0, 0);
        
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
      name: 'Webcam',
      deviceId: 'webcam-default',
      width: this._videoStream ? this._videoStream.videoWidth : 640,
      height: this._videoStream ? this._videoStream.videoHeight : 480,
      frameRate: 30,
      type: 'USB'
    };
  }

  _setConfig(config) {
    if (config.resolution) {
      const [width, height] = config.resolution.split('x').map(Number);
      if (width && height) {
        this._canvas.width = width;
        this._canvas.height = height;
      }
    }
    
    if (config.frameRate) {
      // Frame rate adjustment would require more complex implementation
      this.logger.warn('Frame rate adjustment not supported in this implementation');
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

module.exports = WebcamPlugin;