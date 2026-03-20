'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { PluginManager, PLUGIN_STATES } = require('../../src/plugins/pluginManager');
const { PluginError } = require('../../src/errors');

// Write a minimal valid plugin to a temp file
let tmpDir;
let validPluginPath;

beforeAll(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scrobs-test-'));
  validPluginPath = path.join(tmpDir, 'test-plugin.js');
  fs.writeFileSync(validPluginPath, `
module.exports = {
  name: 'test-plugin',
  version: '1.0.0',
  category: 'test',
  description: 'A test plugin',
  permissions: ['metrics'],
  init: async () => {},
  start: async () => {},
  stop: async () => {}
};
`);
});

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('PluginManager — load', () => {
  let pm;
  beforeEach(() => { pm = new PluginManager(); });

  test('loads a valid plugin', async () => {
    const instance = await pm.loadPlugin(validPluginPath);
    expect(instance.name).toBe('test-plugin');
    expect(instance.state).toBe(PLUGIN_STATES.LOADED);
    expect(pm.hasPlugin('test-plugin')).toBe(true);
  });

  test('rejects missing required fields', async () => {
    const badPath = path.join(tmpDir, 'bad-plugin.js');
    fs.writeFileSync(badPath, 'module.exports = { name: "x", version: "1.0.0" };');
    await expect(pm.loadPlugin(badPath)).rejects.toThrow(PluginError);
  });

  test('rejects invalid plugin name', async () => {
    const badPath = path.join(tmpDir, 'bad-name.js');
    fs.writeFileSync(badPath, `module.exports = {
      name: 'Bad Name!', version: '1.0.0', category: 'x', description: 'x',
      permissions: [], init: () => {}
    };`);
    await expect(pm.loadPlugin(badPath)).rejects.toThrow(PluginError);
  });

  test('rejects blacklisted plugin', async () => {
    const pm2 = new PluginManager({ blacklist: ['test-plugin'] });
    await expect(pm2.loadPlugin(validPluginPath)).rejects.toThrow(PluginError);
  });
});

describe('PluginManager — lifecycle', () => {
  let pm;
  beforeEach(async () => {
    pm = new PluginManager();
    await pm.loadPlugin(validPluginPath);
  });

  test('starts plugin to RUNNING state', async () => {
    await pm.startPlugin('test-plugin');
    expect(pm.getPlugin('test-plugin').state).toBe(PLUGIN_STATES.RUNNING);
  });

  test('stops plugin to STOPPED state', async () => {
    await pm.startPlugin('test-plugin');
    await pm.stopPlugin('test-plugin');
    expect(pm.getPlugin('test-plugin').state).toBe(PLUGIN_STATES.STOPPED);
  });

  test('unloads plugin and removes it', async () => {
    await pm.startPlugin('test-plugin');
    await pm.unloadPlugin('test-plugin');
    expect(pm.hasPlugin('test-plugin')).toBe(false);
  });

  test('getRunning returns only running plugins', async () => {
    expect(pm.getRunning()).toHaveLength(0);
    await pm.startPlugin('test-plugin');
    expect(pm.getRunning()).toHaveLength(1);
  });

  test('getAll returns plugin summaries', () => {
    const all = pm.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe('test-plugin');
  });
});
