'use strict';
const os = require('os');
const fs = require('fs');
const { execFile } = require('child_process');
const util = require('util');

const execFileAsync = util.promisify(execFile);

/**
 * Cross-platform system metrics using Node.js built-in os module.
 * Falls back gracefully on unsupported platforms.
 */
class MetricsProvider {
  constructor() {
    this._lastCpuTimes = os.cpus().map(c => ({ ...c.times }));
    this._platform = process.platform;
  }

  /**
   * CPU usage — computes delta between two samples.
   * Returns 0–100 percentage.
   */
  getCpuUsage() {
    const cpus = os.cpus();
    const totals = cpus.reduce(
      (acc, cpu, i) => {
        const prev = this._lastCpuTimes[i] || cpu.times;
        const idle = cpu.times.idle - (prev.idle || 0);
        const total = Object.values(cpu.times).reduce((s, v) => s + v, 0) -
          Object.values(prev).reduce((s, v) => s + v, 0);
        acc.idle += idle;
        acc.total += total;
        return acc;
      },
      { idle: 0, total: 0 }
    );

    this._lastCpuTimes = cpus.map(c => ({ ...c.times }));

    if (totals.total === 0) return 0;
    return Math.round((1 - totals.idle / totals.total) * 100);
  }

  /** Memory usage percentage. */
  getMemoryUsage() {
    const total = os.totalmem();
    const free = os.freemem();
    return {
      usedPercent: Math.round(((total - free) / total) * 100),
      totalMB: Math.round(total / 1024 / 1024),
      freeMB: Math.round(free / 1024 / 1024),
      usedMB: Math.round((total - free) / 1024 / 1024)
    };
  }

  /** Disk usage — cross-platform. */
  async getDiskUsage(mountPoint = '/') {
    try {
      if (this._platform === 'win32') {
        return this._getDiskUsageWindows();
      }
      return this._getDiskUsageUnix(mountPoint);
    } catch {
      return { usedPercent: 0, totalGB: 0, freeGB: 0 };
    }
  }

  async _getDiskUsageUnix(mountPoint) {
    const { stdout } = await execFileAsync('df', ['-k', mountPoint]);
    const lines = stdout.trim().split('\n');
    if (lines.length < 2) return { usedPercent: 0, totalGB: 0, freeGB: 0 };
    const parts = lines[1].trim().split(/\s+/);
    const total = parseInt(parts[1], 10) * 1024;
    const used = parseInt(parts[2], 10) * 1024;
    const free = parseInt(parts[3], 10) * 1024;
    return {
      usedPercent: total > 0 ? Math.round((used / total) * 100) : 0,
      totalGB: +(total / 1e9).toFixed(1),
      freeGB: +(free / 1e9).toFixed(1)
    };
  }

  async _getDiskUsageWindows() {
    // Use wmic only as last resort on Windows, with argument array (no shell injection)
    const { stdout } = await execFileAsync('wmic', [
      'logicaldisk', 'get', 'size,freespace,caption', '/format:csv'
    ]);
    let totalDisk = 0;
    let freeDisk = 0;
    stdout.split('\n').forEach(line => {
      const parts = line.split(',');
      if (parts.length >= 4) {
        const free = parseInt(parts[1], 10) || 0;
        const size = parseInt(parts[3], 10) || 0;
        if (size > 0) { totalDisk += size; freeDisk += free; }
      }
    });
    return {
      usedPercent: totalDisk > 0 ? Math.round(((totalDisk - freeDisk) / totalDisk) * 100) : 0,
      totalGB: +(totalDisk / 1e9).toFixed(1),
      freeGB: +(freeDisk / 1e9).toFixed(1)
    };
  }

  /** Load average (1, 5, 15 min). Returns zeros on Windows. */
  getLoadAverage() {
    const load = os.loadavg();
    return { '1m': +load[0].toFixed(2), '5m': +load[1].toFixed(2), '15m': +load[2].toFixed(2) };
  }

  /** Uptime in seconds. */
  getUptime() {
    return { systemSeconds: Math.floor(os.uptime()), processSeconds: Math.floor(process.uptime()) };
  }

  /** Aggregate all metrics. */
  async getAll() {
    const [disk, cpuUsage] = await Promise.all([
      this.getDiskUsage(),
      Promise.resolve(this.getCpuUsage())
    ]);
    const mem = this.getMemoryUsage();
    return {
      cpu: { usedPercent: cpuUsage, cores: os.cpus().length },
      memory: mem,
      disk,
      load: this.getLoadAverage(),
      uptime: this.getUptime(),
      platform: { os: this._platform, arch: process.arch, nodeVersion: process.version }
    };
  }
}

module.exports = new MetricsProvider();
