'use strict';
const metricsProvider = require('../../src/providers/metricsProvider');

describe('MetricsProvider', () => {
  test('getCpuUsage returns a number 0-100', () => {
    const cpu = metricsProvider.getCpuUsage();
    expect(typeof cpu).toBe('number');
    expect(cpu).toBeGreaterThanOrEqual(0);
    expect(cpu).toBeLessThanOrEqual(100);
  });

  test('getMemoryUsage has expected shape', () => {
    const mem = metricsProvider.getMemoryUsage();
    expect(mem).toHaveProperty('usedPercent');
    expect(mem).toHaveProperty('totalMB');
    expect(mem).toHaveProperty('freeMB');
    expect(mem).toHaveProperty('usedMB');
    expect(mem.usedPercent).toBeGreaterThanOrEqual(0);
    expect(mem.usedPercent).toBeLessThanOrEqual(100);
    expect(mem.totalMB).toBeGreaterThan(0);
  });

  test('getLoadAverage returns object with 1m/5m/15m', () => {
    const load = metricsProvider.getLoadAverage();
    expect(load).toHaveProperty('1m');
    expect(load).toHaveProperty('5m');
    expect(load).toHaveProperty('15m');
  });

  test('getUptime returns system and process seconds', () => {
    const uptime = metricsProvider.getUptime();
    expect(uptime.systemSeconds).toBeGreaterThan(0);
    expect(uptime.processSeconds).toBeGreaterThanOrEqual(0);
  });

  test('getAll resolves with cpu/memory/disk/load/uptime', async () => {
    const all = await metricsProvider.getAll();
    expect(all).toHaveProperty('cpu');
    expect(all).toHaveProperty('memory');
    expect(all).toHaveProperty('disk');
    expect(all).toHaveProperty('load');
    expect(all).toHaveProperty('uptime');
    expect(all).toHaveProperty('platform');
  });
});
