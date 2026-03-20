const { EventEmitter } = require('events');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class DeviceService extends EventEmitter {
    constructor() {
        super();
        this.devices = new Map();
        this.deviceConfig = this.loadDeviceConfig();
        this.isMonitoring = false;
        this.monitorInterval = null;
        this.adbPath = this.detectADB();
        
        logger.info('DeviceService initialized');
    }

    // Load device configuration from config file
    loadDeviceConfig() {
        try {
            const configPath = path.join(__dirname, '../../config/device-config.json');
            if (fs.existsSync(configPath)) {
                const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                logger.info('Device configuration loaded');
                return config;
            }
        } catch (error) {
            logger.error('Failed to load device configuration:', error.message);
        }
        return { devices: [] };
    }

    // Detect ADB installation
    detectADB() {
        const adbPaths = [
            'adb',
            'C:\\Program Files\\Android\\Android SDK\\platform-tools\\adb.exe',
            'C:\\Users\\%USERNAME%\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe'
        ];

        for (const adbPath of adbPaths) {
            try {
                const result = execSync(`${adbPath} version`, { encoding: 'utf8', stdio: 'pipe' });
                if (result.includes('Android Debug Bridge')) {
                    logger.info(`ADB found at: ${adbPath}`);
                    return adbPath;
                }
            } catch (error) {
                // ADB not found at this path, try next
            }
        }

        logger.warn('ADB not found. Please install Android SDK Platform-Tools.');
        return null;
    }

    // Check if ADB is available
    isADBAvailable() {
        return this.adbPath !== null;
    }

    // Execute ADB command
    async executeADBCommand(command) {
        return new Promise((resolve, reject) => {
            if (!this.isADBAvailable()) {
                return reject(new Error('ADB is not available'));
            }

            const fullCommand = `${this.adbPath} ${command}`;
            logger.debug(`Executing ADB command: ${fullCommand}`);

            exec(fullCommand, (error, stdout, stderr) => {
                if (error) {
                    logger.error(`ADB command failed: ${error.message}`);
                    return reject(error);
                }
                resolve({ stdout, stderr });
            });
        });
    }

    // Get list of connected devices
    async getConnectedDevices() {
        try {
            const { stdout } = await this.executeADBCommand('devices -l');
            const devices = this.parseDeviceList(stdout);
            
            // Update internal device map
            this.updateDeviceMap(devices);
            
            return devices;
        } catch (error) {
            logger.error('Failed to get connected devices:', error.message);
            return [];
        }
    }

    // Parse ADB device list output
    parseDeviceList(output) {
        const lines = output.trim().split('\n');
        const devices = [];

        // Skip header line
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line && !line.startsWith('*')) {
                const [deviceId, status, ...rest] = line.split('\t');
                const deviceInfo = this.parseDeviceInfo(rest.join('\t'));
                
                devices.push({
                    id: deviceId,
                    status: status === 'device' ? 'connected' : status,
                    ...deviceInfo
                });
            }
        }

        return devices;
    }

    // Parse device info from ADB output
    parseDeviceInfo(infoString) {
        const info = {};
        const parts = infoString.split(' ');

        for (const part of parts) {
            if (part.includes(':')) {
                const [key, value] = part.split(':');
                info[key] = value;
            }
        }

        return info;
    }

    // Update internal device map
    updateDeviceMap(devices) {
        const currentDeviceIds = new Set(this.devices.keys());
        const newDeviceIds = new Set(devices.map(d => d.id));

        // Check for disconnected devices
        for (const deviceId of currentDeviceIds) {
            if (!newDeviceIds.has(deviceId)) {
                this.handleDeviceDisconnection(deviceId);
            }
        }

        // Update connected devices
        for (const device of devices) {
            this.devices.set(device.id, device);
            
            if (device.status === 'connected') {
                this.handleDeviceConnection(device);
            }
        }
    }

    // Handle device connection
    handleDeviceConnection(device) {
        logger.info(`Device connected: ${device.id} (${device.product} ${device.model})`);
        
        // Emit connection event
        this.emit('deviceConnected', device);
        
        // Check if device needs configuration
        this.checkDeviceConfiguration(device);
    }

    // Handle device disconnection
    handleDeviceDisconnection(deviceId) {
        const device = this.devices.get(deviceId);
        if (device) {
            logger.info(`Device disconnected: ${deviceId}`);
            
            // Emit disconnection event
            this.emit('deviceDisconnected', deviceId);
            
            this.devices.delete(deviceId);
        }
    }

    // Check and apply device configuration
    checkDeviceConfiguration(device) {
        const config = this.deviceConfig.devices.find(d => d.id === device.id);
        if (config) {
            logger.info(`Applying configuration for device: ${device.id}`);
            // Apply configuration settings
            this.applyDeviceConfiguration(device, config);
        } else {
            logger.info(`No configuration found for device: ${device.id}`);
        }
    }

    // Apply device configuration
    async applyDeviceConfiguration(device, config) {
        try {
            // Example: Set device name if specified
            if (config.name && config.name !== device.model) {
                await this.executeADBCommand(`shell setprop net.hostname ${config.name}`);
                logger.info(`Set device hostname to: ${config.name}`);
            }

            // Add more configuration options as needed
            logger.info(`Configuration applied to device: ${device.id}`);
        } catch (error) {
            logger.error(`Failed to apply configuration to device ${device.id}:`, error.message);
        }
    }

    // Start device monitoring
    startMonitoring(interval = 5000) {
        if (this.isMonitoring) {
            logger.warn('Device monitoring is already running');
            return;
        }

        this.isMonitoring = true;
        this.monitorInterval = setInterval(async () => {
            try {
                const devices = await this.getConnectedDevices();
                
                // Emit status update event
                this.emit('deviceStatusUpdate', devices);
                
            } catch (error) {
                logger.error('Device monitoring error:', error.message);
            }
        }, interval);

        logger.info('Device monitoring started');
    }

    // Stop device monitoring
    stopMonitoring() {
        if (this.isMonitoring && this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
            this.isMonitoring = false;
            logger.info('Device monitoring stopped');
        }
    }

    // Get device by ID
    getDeviceById(deviceId) {
        return this.devices.get(deviceId);
    }

    // Get all devices
    getAllDevices() {
        return Array.from(this.devices.values());
    }

    // Add device configuration
    addDeviceConfiguration(deviceId, config) {
        const existingConfig = this.deviceConfig.devices.find(d => d.id === deviceId);
        
        if (existingConfig) {
            Object.assign(existingConfig, config);
        } else {
            this.deviceConfig.devices.push({ id: deviceId, ...config });
        }

        this.saveDeviceConfig();
        logger.info(`Device configuration added for: ${deviceId}`);
    }

    // Remove device configuration
    removeDeviceConfiguration(deviceId) {
        this.deviceConfig.devices = this.deviceConfig.devices.filter(d => d.id !== deviceId);
        this.saveDeviceConfig();
        logger.info(`Device configuration removed for: ${deviceId}`);
    }

    // Save device configuration to file
    saveDeviceConfig() {
        try {
            const configPath = path.join(__dirname, '../../config/device-config.json');
            fs.writeFileSync(configPath, JSON.stringify(this.deviceConfig, null, 2));
            logger.info('Device configuration saved');
        } catch (error) {
            logger.error('Failed to save device configuration:', error.message);
        }
    }

    // Reboot device
    async rebootDevice(deviceId) {
        try {
            await this.executeADBCommand(`-s ${deviceId} reboot`);
            logger.info(`Reboot command sent to device: ${deviceId}`);
            return true;
        } catch (error) {
            logger.error(`Failed to reboot device ${deviceId}:`, error.message);
            return false;
        }
    }

    // Install APK on device
    async installAPK(deviceId, apkPath) {
        try {
            await this.executeADBCommand(`-s ${deviceId} install -r "${apkPath}"`);
            logger.info(`APK installed on device: ${deviceId}`);
            return true;
        } catch (error) {
            logger.error(`Failed to install APK on device ${deviceId}:`, error.message);
            return false;
        }
    }

    // Get device properties
    async getDeviceProperties(deviceId) {
        try {
            const { stdout } = await this.executeADBCommand(`-s ${deviceId} shell getprop`);
            const properties = this.parseProperties(stdout);
            return properties;
        } catch (error) {
            logger.error(`Failed to get device properties for ${deviceId}:`, error.message);
            return {};
        }
    }

    // Parse device properties
    parseProperties(output) {
        const properties = {};
        const lines = output.trim().split('\n');

        for (const line of lines) {
            const match = line.match(/^\[([^\]]+)\]: \[([^\]]+)\]$/);
            if (match) {
                properties[match[1]] = match[2];
            }
        }

        return properties;
    }

    // Cleanup resources
    cleanup() {
        this.stopMonitoring();
        logger.info('DeviceService cleaned up');
    }
}

module.exports = DeviceService;