const eventEmitter = require('../utils/eventEmitter');

// Test event handlers
class EventHandlers {
  constructor() {
    this.setupHandlers();
  }

  setupHandlers() {
    // Device event handlers
    eventEmitter.on(eventEmitter.EVENT_TYPES.DEVICE_CONNECTED, this.handleDeviceConnected.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.DEVICE_DISCONNECTED, this.handleDeviceDisconnected.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.DEVICE_ERROR, this.handleDeviceError.bind(this));

    // Stream event handlers
    eventEmitter.on(eventEmitter.EVENT_TYPES.STREAM_STARTED, this.handleStreamStarted.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.STREAM_STOPPED, this.handleStreamStopped.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.STREAM_ERROR, this.handleStreamError.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.STREAM_STATUS_UPDATE, this.handleStreamStatusUpdate.bind(this));

    // System event handlers
    eventEmitter.on(eventEmitter.EVENT_TYPES.SYSTEM_ERROR, this.handleSystemError.bind(this));
    eventEmitter.on(eventEmitter.EVENT_TYPES.CONFIG_CHANGED, this.handleConfigChanged.bind(this));
  }

  // Device event handlers
  handleDeviceConnected(deviceInfo) {
    console.log(`🔌 Device connected: ${deviceInfo.name} (${deviceInfo.id})`);
    console.log(`📊 Status: ${deviceInfo.status}`);
  }

  handleDeviceDisconnected(deviceId) {
    console.log(`🔌 Device disconnected: ${deviceId}`);
  }

  handleDeviceError(error) {
    console.error(`❌ Device error: ${error.message}`);
    console.error(`📋 Details:`, error.details);
  }

  // Stream event handlers
  handleStreamStarted(streamInfo) {
    console.log(`🔄 Stream started: ${streamInfo.title}`);
    console.log(`📅 Duration: ${streamInfo.duration} minutes`);
    console.log(`📡 Destination: ${streamInfo.destination}`);
  }

  handleStreamStopped(streamId) {
    console.log(`⏹ Stream stopped: ${streamId}`);
  }

  handleStreamError(error) {
    console.error(`❌ Stream error: ${error.message}`);
    console.error(`📋 Stream ID: ${error.streamId}`);
    console.error(`📊 Error code: ${error.code}`);
  }

  handleStreamStatusUpdate(status) {
    console.log(`📊 Stream status update: ${status.streamId}`);
    console.log(`📈 Viewers: ${status.viewers}`);
    console.log(`🔊 Bitrate: ${status.bitrate} kbps`);
    console.log(`⏱️ Uptime: ${status.uptime} seconds`);
  }

  // System event handlers
  handleSystemError(error) {
    console.error(`⚠️ System error: ${error.message}`);
    console.error(`🔧 Component: ${error.component}`);
    console.error(`📋 Severity: ${error.severity}`);
  }

  handleConfigChanged(config) {
    console.log(`⚙️ Configuration changed: ${config.key}`);
    console.log(`📋 New value:`, config.value);
    console.log(`🔒 Source: ${config.source}`);
  }

  // Test method to trigger events
  triggerTestEvents() {
    console.log("🧪 Triggering test events...");
    
    // Device events
    eventEmitter.emit(eventEmitter.EVENT_TYPES.DEVICE_CONNECTED, {
      id: '1234',
      name: 'Camera 1',
      status: 'online',
      type: 'video'
    });

    eventEmitter.emit(eventEmitter.EVENT_TYPES.DEVICE_ERROR, {
      message: 'Connection timeout',
      details: {
        deviceId: '1234',
        retryCount: 3,
        lastAttempt: new Date().toISOString()
      }
    });

    // Stream events
    eventEmitter.emit(eventEmitter.EVENT_TYPES.STREAM_STARTED, {
      id: 'stream-5678',
      title: 'Test Broadcast',
      duration: 60,
      destination: 'rtmp://stream.example.com/live',
      viewers: 0
    });

    eventEmitter.emit(eventEmitter.EVENT_TYPES.STREAM_STATUS_UPDATE, {
      streamId: 'stream-5678',
      viewers: 15,
      bitrate: 2500,
      uptime: 120,
      status: 'live'
    });

    eventEmitter.emit(eventEmitter.EVENT_TYPES.STREAM_ERROR, {
      message: 'Network interruption',
      streamId: 'stream-5678',
      code: '1001',
      timestamp: new Date().toISOString()
    });

    // System events
    eventEmitter.emit(eventEmitter.EVENT_TYPES.SYSTEM_ERROR, {
      message: 'Memory usage high',
      component: 'stream-processor',
      severity: 'warning',
      memoryUsage: '80%'
    });

    // Config event
    eventEmitter.emit(eventEmitter.EVENT_TYPES.CONFIG_CHANGED, {
      key: 'bitrate',
      value: '2000',
      source: 'admin-panel',
      timestamp: new Date().toISOString()
    });

    console.log("🎉 Test events completed!");
  }
}

module.exports = new EventHandlers();
