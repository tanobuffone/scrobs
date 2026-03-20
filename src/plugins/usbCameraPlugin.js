const PluginBase = require('./basePlugin');

class UsbCameraPlugin extends PluginBase {
  constructor() {
    super();
    this.name = 'usb-camera';
    this.version = '1.0.0';
    this.category = 'camera';
    this.description = 'USB camera source plugin';
    this.permissions = [
      'camera',
      'read',
      'network'
    ];
    this.signature = this._generateSignature();
    
    this._device = null;
    this._captureWorker = null;
  }

  async _init() {
    try {
      const { UsbCamera } = require('node-usb-camera');
      
      const devices = await UsbCamera.getDevices();
      if (devices.length === 0) {
        throw new Error('No USB cameras found');
      }
      
      this._device = new UsbCamera(devices[0].deviceId);
      await this._device.open();
      
      this.logger.info(`USB camera initialized: ${this._device.getDeviceInfo().name}`);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`USB camera initialization failed: ${error.message}`));
    }
  }

  async _start() {
    try {
      await this._device.startCapture();
      this._setStarted(true);
      
      this._captureWorker = this._startCaptureWorker();
      this.logger.info('USB camera capture started');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to start USB camera: ${error.message}`));
    }
  }

  async _stop() {
    try {
      if (this._captureWorker) {
        this._captureWorker.terminate();
        this._captureWorker = null;
      }
      
      await this._device.stopCapture();
      await this._device.close();
      this._setStarted(false);
      
      this.logger.info('USB camera stopped');
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new Error(`Failed to stop USB camera: ${error.message}`));
    }
  }

  async _captureFrame() {
    try {
      const frame = await this._device.captureFrame();
      return frame.toBlob('image/jpeg', 0.8);
    } catch (error) {
      throw new Error(`Failed to capture frame: ${error.message}`);
    }
  }

  _getDeviceInfo() {
    if (!this._device) {
      return null;
    }
    
    return {
      name: this._device.getDeviceInfo().name,
      deviceId: this._device.getDeviceInfo().deviceId,
      width: this._device.getResolution().width,
      height: this._device.getResolution().height,
      frameRate: this._device.getFrameRate(),
      type: 'USB'
    };
  }

  async _setConfig(config) {
    if (config.resolution) {
      const [width, height] = config.resolution.split('x').map(Number);
      if (width && height) {
        await this._device.setResolution({ width, height });
      }
    }
    
    if (config.frameRate) {
      await this._device.setFrameRate(config.frameRate);
    }
    
    return Promise.resolve();
  }

  _startCaptureWorker() {
    const worker = new Worker('./usbCameraWorker.js');
    worker.onmessage = (event) => {
      if (event.data.type === 'frame') {
        this.emit('frameCaptured', event.data.frame);
      }
    };
    
    return worker;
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

module.exports = UsbCameraPlugin;