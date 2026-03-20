const PluginBase = require('./basePlugin');

class MockCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'mock-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'Mock camera source plugin for testing';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._imageIndex = 0;
    this._images = [];
    this._captureInterval = null;
  }

  async _init() {
    try {
      this._loadMockImages();
      this.logger.info('Mock camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Mock camera initialization failed: ${error.message}`));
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
      
      this.logger.info('Mock camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start mock camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = null;
      }
      
      this._setStarted(false);
      this.logger.info('Mock camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop mock camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (this._images.length === 0) {
          reject(new Error('No mock images available'));
          return;
        }

        const image = this._images[this._imageIndex % this._images.length];
        this._imageIndex++;
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        canvas.width = image.width;
        canvas.height = image.height;
        context.drawImage(image, 0, 0);
        
        canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/jpeg', 0.8);
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  _getDeviceInfo() {
    return {
      name: 'Mock Camera',
      deviceId: 'mock-camera',
      width: this._images.length > 0 ? this._images[0].width : 640,
      height: this._images.length > 0 ? this._images[0].height : 480,
      frameRate: this.config.frameRate || 30,
      type: 'Mock',
      imageCount: this._images.length
    };
  }

  async _setConfig(config) {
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

  _loadMockImages() {
    const imagePaths = [
      './mock-images/image1.jpg',
      './mock-images/image2.jpg',
      './mock-images/image3.jpg'
    ];

    return Promise.all(imagePaths.map(path => this._loadImage(path)))
      .then(images => {
        this._images = images.filter(img => img !== null);
      })
      .catch(error => {
        this.logger.warn('Failed to load mock images: ' + error.message);
      });
  }

  _loadImage(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = path;
    });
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

module.exports = MockCameraPlugin;