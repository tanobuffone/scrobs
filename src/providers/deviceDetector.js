'use strict';
const { execFile } = require('child_process');
const fs = require('fs');
const util = require('util');
const logger = require('../utils/logger');

const execFileAsync = util.promisify(execFile);
const PLATFORM = process.platform;

/**
 * Cross-platform camera and screen detector.
 * Linux: uses v4l2-ctl / xrandr / adb
 * macOS: uses system_profiler
 * Windows: uses wmic (argument array — no shell injection)
 */
class DeviceDetector {
  async getAvailableCameras() {
    try {
      if (PLATFORM === 'linux') return this._getCamerasLinux();
      if (PLATFORM === 'darwin') return this._getCamerasMac();
      if (PLATFORM === 'win32') return this._getCamerasWindows();
      return [];
    } catch (err) {
      logger.warn('Camera detection failed', { platform: PLATFORM, error: err.message });
      return [];
    }
  }

  async getAvailableScreens() {
    try {
      if (PLATFORM === 'linux') return this._getScreensLinux();
      if (PLATFORM === 'darwin') return this._getScreensMac();
      if (PLATFORM === 'win32') return this._getScreensWindows();
      return [];
    } catch (err) {
      logger.warn('Screen detection failed', { platform: PLATFORM, error: err.message });
      return [];
    }
  }

  async getConnectedAdbDevices() {
    try {
      const { stdout } = await execFileAsync('adb', ['devices', '-l']);
      return stdout.split('\n')
        .slice(1)
        .filter(l => l.includes('device') && !l.startsWith('*'))
        .map(l => {
          const [serial, ...rest] = l.trim().split(/\s+/);
          return { serial, info: rest.join(' '), type: 'android' };
        });
    } catch {
      return [];
    }
  }

  // ── Linux ───────────────────────────────────────────────────────────────────
  async _getCamerasLinux() {
    const cameras = [];
    // v4l2-ctl approach
    try {
      const { stdout } = await execFileAsync('v4l2-ctl', ['--list-devices']);
      const blocks = stdout.split('\n\n').filter(Boolean);
      blocks.forEach(block => {
        const lines = block.trim().split('\n');
        const name = lines[0].split('(')[0].trim();
        const devices = lines.slice(1).map(l => l.trim()).filter(l => l.startsWith('/dev/video'));
        if (devices.length) {
          cameras.push({ name, id: devices[0], type: 'v4l2', devices });
        }
      });
    } catch {
      // Fallback: scan /dev/video*
      const devs = (fs.existsSync('/dev') ? fs.readdirSync('/dev') : [])
        .filter(f => /^video\d+$/.test(f));
      devs.forEach(d => cameras.push({ name: d, id: `/dev/${d}`, type: 'v4l2' }));
    }
    return cameras;
  }

  async _getScreensLinux() {
    const screens = [];
    try {
      const { stdout } = await execFileAsync('xrandr', ['--query']);
      stdout.split('\n').forEach(line => {
        const match = line.match(/^(\S+) connected(?: primary)? (\d+x\d+\+\d+\+\d+)/);
        if (match) {
          screens.push({ name: match[1], id: match[1], resolution: match[2], type: 'xrandr' });
        }
      });
    } catch {
      screens.push({ name: 'Default Screen', id: '0', type: 'unknown' });
    }
    return screens;
  }

  // ── macOS ───────────────────────────────────────────────────────────────────
  async _getCamerasMac() {
    const cameras = [];
    try {
      const { stdout } = await execFileAsync('system_profiler', ['SPCameraDataType', '-json']);
      const data = JSON.parse(stdout);
      const list = data?.SPCameraDataType || [];
      list.forEach(c => cameras.push({ name: c._name, id: c.spcamera_model_id || c._name, type: 'avfoundation' }));
    } catch { /* best-effort */ }
    return cameras;
  }

  async _getScreensMac() {
    const screens = [];
    try {
      const { stdout } = await execFileAsync('system_profiler', ['SPDisplaysDataType', '-json']);
      const data = JSON.parse(stdout);
      const displays = data?.SPDisplaysDataType || [];
      displays.forEach((d, i) => {
        screens.push({ name: d._name, id: String(i), resolution: d.spdisplays_resolution, type: 'quartz' });
      });
    } catch { /* best-effort */ }
    return screens;
  }

  // ── Windows ─────────────────────────────────────────────────────────────────
  async _getCamerasWindows() {
    const cameras = [];
    try {
      // Argument array — safe from injection
      const { stdout } = await execFileAsync('wmic', [
        'path', 'Win32_PnPEntity',
        'where', "PNPClass='Camera' or PNPClass='Image'",
        'get', 'Name,DeviceID', '/format:csv'
      ]);
      stdout.split('\n').slice(1).forEach(line => {
        const parts = line.split(',');
        if (parts.length >= 3 && parts[2]?.trim()) {
          cameras.push({ name: parts[2].trim(), id: parts[1]?.trim() || parts[2].trim(), type: 'wdm' });
        }
      });
    } catch { /* wmic not available */ }
    return cameras;
  }

  async _getScreensWindows() {
    const screens = [];
    try {
      const { stdout } = await execFileAsync('wmic', [
        'desktopmonitor', 'get', 'Description,MonitorManufacturer,ScreenHeight,ScreenWidth', '/format:csv'
      ]);
      stdout.split('\n').slice(1).forEach((line, i) => {
        const parts = line.split(',');
        if (parts.length >= 3 && parts[1]?.trim()) {
          screens.push({
            name: parts[1].trim(),
            id: String(i),
            resolution: `${parts[4]?.trim() || '?'}x${parts[3]?.trim() || '?'}`,
            type: 'gdi'
          });
        }
      });
    } catch { /* best-effort */ }
    return screens;
  }
}

module.exports = new DeviceDetector();
