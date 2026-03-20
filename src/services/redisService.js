'use strict';
const { createClient } = require('redis');
const logger = require('../utils/logger');

const REDIS_URL = process.env.REDIS_URL || `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

class RedisService {
  constructor() {
    this._client = null;
    this._connected = false;
    this._enabled = process.env.REDIS_ENABLED !== 'false';
  }

  async connect() {
    if (!this._enabled) {
      logger.info('Redis disabled via REDIS_ENABLED=false — using in-memory fallback');
      return;
    }
    if (this._client) return;

    this._client = createClient({
      url: REDIS_URL,
      password: process.env.REDIS_PASSWORD || undefined,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.error('Redis max reconnect attempts reached');
            return new Error('Redis max reconnects');
          }
          const delay = Math.min(retries * 200, 5000);
          logger.warn(`Redis reconnecting in ${delay}ms (attempt ${retries})`);
          return delay;
        }
      }
    });

    this._client.on('connect', () => {
      this._connected = true;
      logger.info('Redis connected', { url: REDIS_URL });
    });
    this._client.on('error', (err) => {
      logger.error('Redis client error', { error: err.message });
    });
    this._client.on('end', () => {
      this._connected = false;
      logger.warn('Redis connection closed');
    });

    await this._client.connect();
  }

  get isConnected() { return this._connected; }

  async get(key) {
    if (!this._client || !this._connected) return null;
    return this._client.get(key);
  }

  async set(key, value, ttlSeconds) {
    if (!this._client || !this._connected) return false;
    const opts = ttlSeconds ? { EX: ttlSeconds } : {};
    await this._client.set(key, typeof value === 'string' ? value : JSON.stringify(value), opts);
    return true;
  }

  async del(key) {
    if (!this._client || !this._connected) return false;
    await this._client.del(key);
    return true;
  }

  async getJSON(key) {
    const raw = await this.get(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }

  async setJSON(key, value, ttlSeconds) {
    return this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async disconnect() {
    if (this._client) {
      await this._client.quit().catch(() => {});
      this._client = null;
      this._connected = false;
    }
  }

  healthInfo() {
    return {
      enabled: this._enabled,
      connected: this._connected,
      url: REDIS_URL.replace(/:[^:@]+@/, ':***@') // mask password
    };
  }
}

module.exports = new RedisService();
