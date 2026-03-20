const logger = require('../utils/logger');

class PluginRegistry {
  constructor() {
    this.registry = new Map();
    this.categories = new Map();
  }

  registerPlugin(plugin) {
    if (!plugin.name || !plugin.category) {
      throw new Error('Plugin must have name and category properties');
    }

    this.registry.set(plugin.name, plugin);
    
    if (!this.categories.has(plugin.category)) {
      this.categories.set(plugin.category, new Set());
    }
    this.categories.get(plugin.category).add(plugin.name);

    logger.info(`Plugin registered: ${plugin.name} (${plugin.category})`);
  }

  unregisterPlugin(pluginName) {
    const plugin = this.registry.get(pluginName);
    if (plugin) {
      this.categories.get(plugin.category).delete(pluginName);
      this.registry.delete(pluginName);
      
      logger.info(`Plugin unregistered: ${pluginName}`);
    }
  }

  getPlugin(pluginName) {
    return this.registry.get(pluginName);
  }

  getPlugins() {
    return Array.from(this.registry.values());
  }

  getPluginsByCategory(category) {
    if (!this.categories.has(category)) {
      return [];
    }

    return Array.from(this.categories.get(category))
      .map(name => this.registry.get(name));
  }

  getCategories() {
    return Array.from(this.categories.keys());
  }

  hasPlugin(pluginName) {
    return this.registry.has(pluginName);
  }

  hasCategory(category) {
    return this.categories.has(category);
  }

  clear() {
    this.registry.clear();
    this.categories.clear();
    logger.info('Plugin registry cleared');
  }
}

module.exports = PluginRegistry;