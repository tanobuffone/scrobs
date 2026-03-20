const logger = require('../utils/logger');

class EventEmitter {
  constructor() {
    this.events = {};
    this.eventHistory = [];
  }

  // Event types
  static EVENT_TYPES = {
    DEVICE_CONNECTED: 'device.connected',
    DEVICE_DISCONNECTED: 'device.disconnected',
    DEVICE_ERROR: 'device.error',
    STREAM_STARTED: 'stream.started',
    STREAM_STOPPED: 'stream.stopped',
    STREAM_ERROR: 'stream.error',
    STREAM_STATUS_UPDATE: 'stream.status.update',
    SYSTEM_ERROR: 'system.error',
    CONFIG_CHANGED: 'config.changed'
  };

  // Subscribe to an event
  on(eventName, callback) {
    if (!this.events[eventName]) {
      this.events[eventName] = [];
    }
    this.events[eventName].push(callback);
    logger.info(`Subscribed to event: ${eventName}`);
  }

  // Unsubscribe from an event
  off(eventName, callback) {
    if (this.events[eventName]) {
      this.events[eventName] = this.events[eventName].filter(cb => cb !== callback);
      logger.info(`Unsubscribed from event: ${eventName}`);
    }
  }

  // Publish an event
  emit(eventName, data = null) {
    if (!this.events[eventName]) {
      logger.warn(`No subscribers for event: ${eventName}`);
      return;
    }

    const timestamp = new Date().toISOString();
    const event = { 
      eventName, 
      data, 
      timestamp,
      source: 'event-emitter'
    };

    // Log the event
    this.logEvent(event);

    // Execute all callbacks
    this.events[eventName].forEach(callback => {
      try {
        callback(data, event);
      } catch (error) {
        logger.error(`Error in event handler for ${eventName}:`, error);
      }
    });
  }

  // Log event to history and audit
  logEvent(event) {
    this.eventHistory.push(event);
    
    // Keep only last 1000 events to prevent memory issues
    if (this.eventHistory.length > 1000) {
      this.eventHistory.shift();
    }

    logger.info(`Event emitted: ${event.eventName}`, { event });
  }

  // Get event history
  getEventHistory(limit = 100) {
    return this.eventHistory.slice(-limit);
  }

  // Clear event history
  clearEventHistory() {
    this.eventHistory = [];
    logger.info('Event history cleared');
  }

  // Get subscribers count for an event
  getSubscribersCount(eventName) {
    return this.events[eventName] ? this.events[eventName].length : 0;
  }
}

module.exports = new EventEmitter();
