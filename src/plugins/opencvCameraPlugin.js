const PluginBase = require('./basePlugin');

class OpenCVCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'opencv-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'OpenCV camera source plugin';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._capture = null;
    this._frameBuffer = null;
    this._captureInterval = null;
  }

  async _init() {
    try {
      const cv = require('opencv4nodejs');
      
      this._capture = new cv.VideoCapture(0);
      this._frameBuffer = new cv.Mat();
      
      this.logger.info('OpenCV camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`OpenCV camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      this._setStarted(true);
      
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this.emit('frameCaptured', frame);
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('OpenCV camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start OpenCV camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      if (this._capture) {
        this._capture.release();
        this._capture = null;
      }
      
      if (this._frameBuffer) {
        this._frameBuffer.delete();
        this._frameBuffer = null;
      }
      
      this._setStarted(false);
      this.logger.info('OpenCV camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop OpenCV camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._capture) {
          reject(new Error('OpenCV capture not initialized'));
          return;
        }

        this._capture.read(this._frameBuffer);
        
        const image = cv.imencode('.jpg', this._frameBuffer);
        resolve(image);
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'OpenCV Camera',
      deviceId: 'opencv-camera',
      width: this._capture ? this._capture.get(cv.CAP_PROP_FRAME_WIDTH) : 640,
      height: this._capture ? this._capture.get(cv.CAP_PROP_FRAME_HEIGHT) : 480,
      frameRate: this.config.frameRate || 30,
      type: 'OpenCV'
    };
  }

  async _setConfig(config) {
    if (config.frameRate) {
      if (this._capture) {
        this._capture.set(cv.CAP_PROP_FPS, config.frameRate);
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

module.exports = OpenCVCameraPlugin;