const PluginBase = require('./basePlugin');

class StreamCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'stream-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'Streaming camera source plugin with real-time processing';
    this.permissions = [
      'camera',
      'read',
      'network',
      'write'
    ];
    this.signature = this._generateSignature();
    
    this._streamUrl = null;
    this._videoElement = null;
    this._canvas = null;
    this._context = null;
    this._captureInterval = null;
    this._processingPipeline = [];
  }

  async _init() {
    try {
      this._videoElement = document.createElement('video');
      this._canvas = document.createElement('canvas');
      this._context = this._canvas.getContext('2d');
      
      this.logger.info('Stream camera plugin initialized');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Stream camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      if (!this.config.url) {
        throw new Error('Stream URL is required');
      }
      
      this._streamUrl = this.config.url;
      this._videoElement.src = this._streamUrl;
      
      await new Promise((resolve, reject) => {
        this._videoElement.onloadedmetadata = () => resolve();
        this._videoElement.onerror = () => reject(new Error('Failed to load video stream'));
      });
      
      this._videoElement.play();
      this._setStarted(true);
      
      // Initialize processing pipeline
      this._initializeProcessingPipeline();
      
      this._captureInterval = setInterval(() => {
        this._captureFrame().then(frame => {
          this._processFrame(frame).then(processedFrame => {
            this.emit('frameCaptured', processedFrame);
          }).catch(error => {
            this.logger.error('Processing error: ' + error.message);
          });
        }).catch(error => {
          this.logger.error('Frame capture error: ' + error.message);
        });
      }, 1000 / (this.config.frameRate || 30));
      
      this.logger.info('Stream camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start stream camera: ${error.message}`));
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
      this.logger.info('Stream camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop stream camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    return new Promise((resolve, reject) => {
      try {
        if (!this._videoElement || !this._videoElement.videoWidth) {
          reject(new Error('Video stream not ready'));
          return;
        }

        this._canvas.width = this._videoElement.videoWidth;
        this._canvas.height = this._videoElement.videoHeight;
        
        this._context.drawImage(this._videoElement, 0, 0);
        
        this._canvas.toBlob((blob) => {
          resolve({
            blob: blob,
            width: this._videoElement.videoWidth,
            height: this._videoElement.videoHeight,
            timestamp: Date.now()
          });
        }, 'image/jpeg', 0.8);
      } catch (error) {
        reject(new Error(`Failed to capture frame: ${error.message}`));
      }
    });
  }

  async _processFrame(frame) {
    let processedFrame = frame;
    
    // Apply processing pipeline
    for (const processor of this._processingPipeline) {
      processedFrame = await processor(processedFrame);
    }
    
    return processedFrame;
  }

  _getDeviceInfo() {
    return {
      name: 'Stream Camera',
      deviceId: 'stream-camera',
      url: this._streamUrl,
      width: this._videoElement ? this._videoElement.videoWidth : 640,
      height: this._videoElement ? this._videoElement.videoHeight : 480,
      frameRate: this.config.frameRate || 30,
      type: 'Stream',
      processingPipeline: this._processingPipeline.length
    };
  }

  async _setConfig(config) {
    if (config.url) {
      this._streamUrl = config.url;
      this._videoElement.src = this._streamUrl;
    }
    
    if (config.frameRate) {
      // Frame rate adjustment handled by capture interval
      if (this._captureInterval) {
        clearInterval(this._captureInterval);
        this._captureInterval = setInterval(() => {
          this._captureFrame().then(frame => {
            this._processFrame(frame).then(processedFrame => {
              this.emit('frameCaptured', processedFrame);
            }).catch(error => {
              this.logger.error('Processing error: ' + error.message);
            });
          }).catch(error => {
            this.logger.error('Frame capture error: ' + error.message);
          });
        }, 1000 / config.frameRate);
      }
    }
    
    if (config.processingPipeline) {
      this._processingPipeline = config.processingPipeline;
    }
    
    return Promise.resolve();
  }

  _initializeProcessingPipeline() {
    // Default processing pipeline
    this._processingPipeline = [
      this._resizeFrame,
      this._applyFilters,
      this._detectObjects
    ];
  }

  async _resizeFrame(frame) {
    return new Promise((resolve) => {
      // Resize frame logic here
      resolve(frame);
    });
  }

  async _applyFilters(frame) {
    return new Promise((resolve) => {
      // Apply filters logic here
      resolve(frame);
    });
  }

  async _detectObjects(frame) {
    return new Promise((resolve) => {
      // Object detection logic here
      resolve(frame);
    });
  }

  addProcessor(processor) {
    this._processingPipeline.push(processor);
    this.logger.info('Processor added to pipeline');
  }

  removeProcessor(processor) {
    const index = this._processingPipeline.indexOf(processor);
    if (index > -1) {
      this._processingPipeline.splice(index, 1);
      this.logger.info('Processor removed from pipeline');
    }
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

module.exports = StreamCameraPlugin;