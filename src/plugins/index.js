const PluginManager = require('./pluginManager');
const PluginRegistry = require('./pluginRegistry');
const PluginSecurity = require('./pluginSecurity');

module.exports = {
  PluginManager,
  PluginRegistry,
  PluginSecurity,
  loadPlugin: (pluginPath) => {
    return PluginManager.loadPlugin(pluginPath);
  },
  registerPlugin: (plugin) => {
    return PluginRegistry.registerPlugin(plugin);
  },
  validatePlugin: (plugin) => {
    return PluginSecurity.validatePlugin(plugin);
  }
};