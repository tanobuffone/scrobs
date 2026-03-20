const crypto = require('crypto');
const logger = require('../utils/logger');

class PluginSecurity {
  constructor() {
    this.whitelist = new Set();
    this.blacklist = new Set();
    this.requiredPermissions = new Set([
      'read',
      'write',
      'network',
      'camera'
    ]);
  }

  validatePlugin(plugin) {
    if (!plugin || typeof plugin !== 'object') {
      throw new Error('Plugin must be an object');
    }

    this._validatePluginStructure(plugin);
    this._validatePluginPermissions(plugin);
    this._validatePluginSignature(plugin);
    this._checkSecurityLists(plugin);

    return true;
  }

  _validatePluginStructure(plugin) {
    const requiredProperties = [
      'name',
      'version',
      'category',
      'description',
      'permissions',
      'main'
    ];

    for (const prop of requiredProperties) {
      if (!plugin.hasOwnProperty(prop)) {
        throw new Error(`Plugin missing required property: ${prop}`);
      }
    }

    if (typeof plugin.name !== 'string' || plugin.name.trim() === '') {
      throw new Error('Plugin name must be a non-empty string');
    }

    if (typeof plugin.version !== 'string') {
      throw new Error('Plugin version must be a string');
    }

    if (typeof plugin.category !== 'string') {
      throw new Error('Plugin category must be a string');
    }

    if (typeof plugin.description !== 'string') {
      throw new Error('Plugin description must be a string');
    }

    if (!Array.isArray(plugin.permissions)) {
      throw new Error('Plugin permissions must be an array');
    }

    if (typeof plugin.main !== 'function') {
      throw new Error('Plugin main must be a function');
    }
  }

  _validatePluginPermissions(plugin) {
    for (const permission of plugin.permissions) {
      if (!this.requiredPermissions.has(permission)) {
        throw new Error(`Invalid permission: ${permission}`);
      }
    }

    if (!plugin.permissions.includes('camera')) {
      throw new Error('Plugin must have camera permission');
    }
  }

  _validatePluginSignature(plugin) {
    const signature = this._generatePluginSignature(plugin);
    const expectedSignature = plugin.signature;

    if (!expectedSignature || signature !== expectedSignature) {
      throw new Error('Plugin signature validation failed');
    }
  }

  _generatePluginSignature(plugin) {
    const pluginData = JSON.stringify({
      name: plugin.name,
      version: plugin.version,
      category: plugin.category,
      permissions: plugin.permissions.sort()
    });

    return crypto.createHash('sha256')
      .update(pluginData)
      .digest('hex');
  }

  _checkSecurityLists(plugin) {
    if (this.blacklist.has(plugin.name)) {
      throw new Error(`Plugin is blacklisted: ${plugin.name}`);
    }

    if (!this.whitelist.has(plugin.name) && this.whitelist.size > 0) {
      throw new Error(`Plugin is not whitelisted: ${plugin.name}`);
    }
  }

  addToWhitelist(pluginName) {
    this.whitelist.add(pluginName);
    logger.info(`Plugin added to whitelist: ${pluginName}`);
  }

  addToBlacklist(pluginName) {
    this.blacklist.add(pluginName);
    logger.info(`Plugin added to blacklist: ${pluginName}`);
  }

  removeFromWhitelist(pluginName) {
    this.whitelist.delete(pluginName);
    logger.info(`Plugin removed from whitelist: ${pluginName}`);
  }

  removeFromBlacklist(pluginName) {
    this.blacklist.delete(pluginName);
    logger.info(`Plugin removed from blacklist: ${pluginName}`);
  }

  clearWhitelist() {
    this.whitelist.clear();
    logger.info('Plugin whitelist cleared');
  }

  clearBlacklist() {
    this.blacklist.clear();
    logger.info('Plugin blacklist cleared');
  }
}

module.exports = PluginSecurity;