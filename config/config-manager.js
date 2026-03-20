const fs = require('fs');
const path = require('path');

class ConfigManager {
  constructor() {
    this.configPath = path.join(__dirname, 'config');
    this.configFiles = {
      main: 'config.json',
      device: 'device-config.json',
      stream: 'stream-config.json'
    };
    this.configCache = {};
    this.watchers = {};
    this.loadAllConfigs();
  }

  // Load all configuration files
  loadAllConfigs() {
    Object.keys(this.configFiles).forEach(key => {
      this.loadConfig(key);
    });
  }

  // Load a specific configuration file
  loadConfig(configType) {
    const filePath = path.join(this.configPath, this.configFiles[configType]);
    
    try {
      if (fs.existsSync(filePath)) {
        const rawConfig = fs.readFileSync(filePath, 'utf8');
        const parsedConfig = this.validateConfig(configType, JSON.parse(rawConfig));
        this.configCache[configType] = parsedConfig;
        console.log(`Loaded ${configType} config successfully`);
      } else {
        console.warn(`Config file not found: ${filePath}`);
        this.configCache[configType] = this.getDefaultConfig(configType);
      }
    } catch (error) {
      console.error(`Error loading ${configType} config:`, error);
      this.configCache[configType] = this.getDefaultConfig(configType);
    }
  }

  // Get default configuration for a specific type
  getDefaultConfig(configType) {
    const defaults = {
      main: {
        app: {
          name: 'Configuration Management System',
          version: '1.0.0',
          environment: 'development',
          debugMode: true,
          autoSave: true
        },
        paths: {
          configDir: './config',
          dataDir: './data',
          logsDir: './logs',
          tempDir: './temp',
          backupDir: './backups'
        },
        network: {
          httpPort: 8080,
          httpsPort: 8443,
          apiEndpoint: 'http://localhost:8080/api',
          timeout: 30000,
          maxConnections: 100
        },
        security: {
          enableEncryption: true,
          encryptionKey: 'default-encryption-key-change-in-production',
          enableAuthentication: true,
          sessionTimeout: 3600000
        },
        logging: {
          level: 'info',
          fileSizeLimit: '10MB',
          maxFiles: 5,
          colorize: true,
          timestampFormat: 'YYYY-MM-DD HH:mm:ss'
        },
        performance: {
          maxMemoryUsage: '2GB',
          cacheSize: '256MB',
          maxConcurrentTasks: 10,
          autoCleanup: true
        },
        hotReload: {
          enabled: true,
          interval: 5000,
          watchFiles: [
            'config/config.json',
            'config/device-config.json',
            'config/stream-config.json'
          ]
        }
      },
      device: {
        devices: {
          primaryDevice: {
            id: 'primary',
            name: 'Main Device',
            type: 'desktop',
            platform: 'windows',
            osVersion: '11',
            manufacturer: 'Generic',
            model: 'Desktop PC',
            enabled: true,
            priority: 1
          },
          secondaryDevice: {
            id: 'secondary',
            name: 'Secondary Device',
            type: 'laptop',
            platform: 'windows',
            osVersion: '11',
            manufacturer: 'Generic',
            model: 'Laptop',
            enabled: false,
            priority: 2
          }
        },
        inputDevices: {
          keyboard: {
            enabled: true,
            layout: 'en-US',
            repeatDelay: 500,
            repeatRate: 30
          },
          mouse: {
            enabled: true,
            sensitivity: 1.0,
            acceleration: true,
            scrollSpeed: 1.0
          },
          touchscreen: {
            enabled: false,
            multiTouch: true,
            gestureSupport: true
          }
        },
        outputDevices: {
          display: {
            primaryMonitor: {
              id: 'monitor-1',
              name: 'Primary Monitor',
              resolution: '1920x1080',
              refreshRate: 60,
              colorDepth: 24,
              enabled: true
            },
            secondaryMonitor: {
              id: 'monitor-2',
              name: 'Secondary Monitor',
              resolution: '1920x1080',
              refreshRate: 60,
              colorDepth: 24,
              enabled: false
            }
          },
          audio: {
            outputDevice: {
              id: 'audio-output',
              name: 'Speakers',
              volume: 50,
              muted: false,
              enabled: true
            },
            inputDevice: {
              id: 'audio-input',
              name: 'Microphone',
              volume: 50,
              muted: false,
              enabled: true
            }
          }
        },
        storage: {
          primaryDrive: {
            id: 'C:',
            name: 'System Drive',
            type: 'SSD',
            totalSpace: '500GB',
            freeSpace: '200GB',
            enabled: true
          },
          backupDrive: {
            id: 'D:',
            name: 'Backup Drive',
            type: 'HDD',
            totalSpace: '2TB',
            freeSpace: '1.5TB',
            enabled: false
          }
        },
        networkDevices: {
          primaryNetwork: {
            id: 'ethernet',
            name: 'Ethernet Connection',
            type: 'wired',
            ipAddress: '192.168.1.100',
            subnetMask: '255.255.255.0',
            gateway: '192.168.1.1',
            enabled: true,
            speed: '1Gbps'
          },
          secondaryNetwork: {
            id: 'wifi',
            name: 'Wi-Fi Connection',
            type: 'wireless',
            ipAddress: '192.168.1.101',
            subnetMask: '255.255.255.0',
            gateway: '192.168.1.1',
            enabled: false,
            speed: '300Mbps'
          }
        }
      },
      stream: {
        video: {
          primaryStream: {
            id: 'main-video',
            name: 'Main Video Stream',
            enabled: true,
            source: 'camera',
            deviceId: 'camera-1',
            resolution: '1920x1080',
            frameRate: 30,
            bitrate: '5000kbps',
            codec: 'h264',
            format: 'mp4',
            quality: 'high',
            bufferSize: '2MB',
            maxDuration: '3600s'
          },
          secondaryStream: {
            id: 'secondary-video',
            name: 'Secondary Video Stream',
            enabled: false,
            source: 'screen',
            deviceId: 'screen-1',
            resolution: '1280x720',
            frameRate: 15,
            bitrate: '2000kbps',
            codec: 'h264',
            format: 'mp4',
            quality: 'medium',
            bufferSize: '1MB',
            maxDuration: '1800s'
          }
        },
        audio: {
          primaryAudio: {
            id: 'main-audio',
            name: 'Main Audio Stream',
            enabled: true,
            source: 'microphone',
            deviceId: 'mic-1',
            sampleRate: 44100,
            channels: 2,
            bitrate: '128kbps',
            codec: 'aac',
            format: 'mp3',
            quality: 'high',
            bufferSize: '512KB'
          },
          secondaryAudio: {
            id: 'secondary-audio',
            name: 'Secondary Audio Stream',
            enabled: false,
            source: 'system',
            deviceId: 'system-audio',
            sampleRate: 22050,
            channels: 1,
            bitrate: '64kbps',
            codec: 'aac',
            format: 'mp3',
            quality: 'low',
            bufferSize: '256KB'
          }
        },
        streaming: {
          protocol: 'rtmp',
          serverUrl: 'rtmp://localhost/live',
          streamKey: 'default-stream-key',
          maxBitrate: '8000kbps',
          minBitrate: '1000kbps',
          adaptiveBitrate: true,
          bufferTime: '2s',
          reconnectAttempts: 3,
          reconnectDelay: 5000
        },
        recording: {
          enabled: true,
          format: 'mp4',
          quality: 'high',
          maxFileSize: '2GB',
          autoSplit: true,
          splitDuration: '1800s',
          outputDir: './recordings',
          includeTimestamp: true,
          includeMetadata: true
        },
        broadcast: {
          enabled: false,
          platform: 'twitch',
          channel: 'default-channel',
          delay: 0,
          maxViewers: 0,
          chatEnabled: true,
          chatModeration: true
        },
        processing: {
          enabled: true,
          transcoding: true,
          hardwareAcceleration: true,
          maxConcurrentProcesses: 2,
          priority: 'normal',
          tempDir: './temp/processing'
        },
        monitoring: {
          enabled: true,
          metrics: ['cpu', 'memory', 'network', 'disk'],
          interval: 1000,
          alerts: ['high-cpu', 'low-memory', 'network-loss'],
          thresholds: {
            cpu: 80,
            memory: 80,
            disk: 90
          }
        }
      }
    };

    return defaults[configType] || {};
  }

  // Validate configuration against schema
  validateConfig(configType, config) {
    const schema = this.getSchema(configType);
    const validated = {};

    for (const [key, value] of Object.entries(schema)) {
      if (config[key] !== undefined) {
        validated[key] = this.validateField(value, config[key]);
      } else {
        validated[key] = value.default;
      }
    }

    return validated;
  }

  // Get validation schema for a config type
  getSchema(configType) {
    const schemas = {
      main: {
        app: {
          type: 'object',
          properties: {
            name: { type: 'string', default: 'Configuration Management System' },
            version: { type: 'string', default: '1.0.0' },
            environment: { type: 'string', default: 'development' },
            debugMode: { type: 'boolean', default: true },
            autoSave: { type: 'boolean', default: true }
          }
        },
        paths: {
          type: 'object',
          properties: {
            configDir: { type: 'string', default: './config' },
            dataDir: { type: 'string', default: './data' },
            logsDir: { type: 'string', default: './logs' },
            tempDir: { type: 'string', default: './temp' },
            backupDir: { type: 'string', default: './backups' }
          }
        },
        network: {
          type: 'object',
          properties: {
            httpPort: { type: 'number', default: 8080 },
            httpsPort: { type: 'number', default: 8443 },
            apiEndpoint: { type: 'string', default: 'http://localhost:8080/api' },
            timeout: { type: 'number', default: 30000 },
            maxConnections: { type: 'number', default: 100 }
          }
        },
        security: {
          type: 'object',
          properties: {
            enableEncryption: { type: 'boolean', default: true },
            encryptionKey: { type: 'string', default: 'default-encryption-key-change-in-production' },
            enableAuthentication: { type: 'boolean', default: true },
            sessionTimeout: { type: 'number', default: 3600000 }
          }
        },
        logging: {
          type: 'object',
          properties: {
            level: { type: 'string', default: 'info' },
            fileSizeLimit: { type: 'string', default: '10MB' },
            maxFiles: { type: 'number', default: 5 },
            colorize: { type: 'boolean', default: true },
            timestampFormat: { type: 'string', default: 'YYYY-MM-DD HH:mm:ss' }
          }
        },
        performance: {
          type: 'object',
          properties: {
            maxMemoryUsage: { type: 'string', default: '2GB' },
            cacheSize: { type: 'string', default: '256MB' },
            maxConcurrentTasks: { type: 'number', default: 10 },
            autoCleanup: { type: 'boolean', default: true }
          }
        },
        hotReload: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            interval: { type: 'number', default: 5000 },
            watchFiles: { type: 'array', default: ['config/config.json', 'config/device-config.json', 'config/stream-config.json'] }
          }
        }
      },
      device: {
        devices: {
          type: 'object',
          properties: {
            primaryDevice: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'primary' },
                name: { type: 'string', default: 'Main Device' },
                type: { type: 'string', default: 'desktop' },
                platform: { type: 'string', default: 'windows' },
                osVersion: { type: 'string', default: '11' },
                manufacturer: { type: 'string', default: 'Generic' },
                model: { type: 'string', default: 'Desktop PC' },
                enabled: { type: 'boolean', default: true },
                priority: { type: 'number', default: 1 }
              }
            },
            secondaryDevice: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'secondary' },
                name: { type: 'string', default: 'Secondary Device' },
                type: { type: 'string', default: 'laptop' },
                platform: { type: 'string', default: 'windows' },
                osVersion: { type: 'string', default: '11' },
                manufacturer: { type: 'string', default: 'Generic' },
                model: { type: 'string', default: 'Laptop' },
                enabled: { type: 'boolean', default: false },
                priority: { type: 'number', default: 2 }
              }
            }
          }
        },
        inputDevices: {
          type: 'object',
          properties: {
            keyboard: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean', default: true },
                layout: { type: 'string', default: 'en-US' },
                repeatDelay: { type: 'number', default: 500 },
                repeatRate: { type: 'number', default: 30 }
              }
            },
            mouse: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean', default: true },
                sensitivity: { type: 'number', default: 1.0 },
                acceleration: { type: 'boolean', default: true },
                scrollSpeed: { type: 'number', default: 1.0 }
              }
            },
            touchscreen: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean', default: false },
                multiTouch: { type: 'boolean', default: true },
                gestureSupport: { type: 'boolean', default: true }
              }
            }
          }
        },
        outputDevices: {
          type: 'object',
          properties: {
            display: {
              type: 'object',
              properties: {
                primaryMonitor: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', default: 'monitor-1' },
                    name: { type: 'string', default: 'Primary Monitor' },
                    resolution: { type: 'string', default: '1920x1080' },
                    refreshRate: { type: 'number', default: 60 },
                    colorDepth: { type: 'number', default: 24 },
                    enabled: { type: 'boolean', default: true }
                  }
                },
                secondaryMonitor: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', default: 'monitor-2' },
                    name: { type: 'string', default: 'Secondary Monitor' },
                    resolution: { type: 'string', default: '1920x1080' },
                    refreshRate: { type: 'number', default: 60 },
                    colorDepth: { type: 'number', default: 24 },
                    enabled: { type: 'boolean', default: false }
                  }
                }
              }
            },
            audio: {
              type: 'object',
              properties: {
                outputDevice: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', default: 'audio-output' },
                    name: { type: 'string', default: 'Speakers' },
                    volume: { type: 'number', default: 50 },
                    muted: { type: 'boolean', default: false },
                    enabled: { type: 'boolean', default: true }
                  }
                },
                inputDevice: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', default: 'audio-input' },
                    name: { type: 'string', default: 'Microphone' },
                    volume: { type: 'number', default: 50 },
                    muted: { type: 'boolean', default: false },
                    enabled: { type: 'boolean', default: true }
                  }
                }
              }
            }
          }
        },
        storage: {
          type: 'object',
          properties: {
            primaryDrive: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'C:' },
                name: { type: 'string', default: 'System Drive' },
                type: { type: 'string', default: 'SSD' },
                totalSpace: { type: 'string', default: '500GB' },
                freeSpace: { type: 'string', default: '200GB' },
                enabled: { type: 'boolean', default: true }
              }
            },
            backupDrive: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'D:' },
                name: { type: 'string', default: 'Backup Drive' },
                type: { type: 'string', default: 'HDD' },
                totalSpace: { type: 'string', default: '2TB' },
                freeSpace: { type: 'string', default: '1.5TB' },
                enabled: { type: 'boolean', default: false }
              }
            }
          }
        },
        networkDevices: {
          type: 'object',
          properties: {
            primaryNetwork: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'ethernet' },
                name: { type: 'string', default: 'Ethernet Connection' },
                type: { type: 'string', default: 'wired' },
                ipAddress: { type: 'string', default: '192.168.1.100' },
                subnetMask: { type: 'string', default: '255.255.255.0' },
                gateway: { type: 'string', default: '192.168.1.1' },
                enabled: { type: 'boolean', default: true },
                speed: { type: 'string', default: '1Gbps' }
              }
            },
            secondaryNetwork: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'wifi' },
                name: { type: 'string', default: 'Wi-Fi Connection' },
                type: { type: 'string', default: 'wireless' },
                ipAddress: { type: 'string', default: '192.168.1.101' },
                subnetMask: { type: 'string', default: '255.255.255.0' },
                gateway: { type: 'string', default: '192.168.1.1' },
                enabled: { type: 'boolean', default: false },
                speed: { type: 'string', default: '300Mbps' }
              }
            }
          }
        }
      },
      stream: {
        video: {
          type: 'object',
          properties: {
            primaryStream: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'main-video' },
                name: { type: 'string', default: 'Main Video Stream' },
                enabled: { type: 'boolean', default: true },
                source: { type: 'string', default: 'camera' },
                deviceId: { type: 'string', default: 'camera-1' },
                resolution: { type: 'string', default: '1920x1080' },
                frameRate: { type: 'number', default: 30 },
                bitrate: { type: 'string', default: '5000kbps' },
                codec: { type: 'string', default: 'h264' },
                format: { type: 'string', default: 'mp4' },
                quality: { type: 'string', default: 'high' },
                bufferSize: { type: 'string', default: '2MB' },
                maxDuration: { type: 'string', default: '3600s' }
              }
            },
            secondaryStream: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'secondary-video' },
                name: { type: 'string', default: 'Secondary Video Stream' },
                enabled: { type: 'boolean', default: false },
                source: { type: 'string', default: 'screen' },
                deviceId: { type: 'string', default: 'screen-1' },
                resolution: { type: 'string', default: '1280x720' },
                frameRate: { type: 'number', default: 15 },
                bitrate: { type: 'string', default: '2000kbps' },
                codec: { type: 'string', default: 'h264' },
                format: { type: 'string', default: 'mp4' },
                quality: { type: 'string', default: 'medium' },
                bufferSize: { type: 'string', default: '1MB' },
                maxDuration: { type: 'string', default: '1800s' }
              }
            }
          }
        },
        audio: {
          type: 'object',
          properties: {
            primaryAudio: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'main-audio' },
                name: { type: 'string', default: 'Main Audio Stream' },
                enabled: { type: 'boolean', default: true },
                source: { type: 'string', default: 'microphone' },
                deviceId: { type: 'string', default: 'mic-1' },
                sampleRate: { type: 'number', default: 44100 },
                channels: { type: 'number', default: 2 },
                bitrate: { type: 'string', default: '128kbps' },
                codec: { type: 'string', default: 'aac' },
                format: { type: 'string', default: 'mp3' },
                quality: { type: 'string', default: 'high' },
                bufferSize: { type: 'string', default: '512KB' }
              }
            },
            secondaryAudio: {
              type: 'object',
              properties: {
                id: { type: 'string', default: 'secondary-audio' },
                name: { type: 'string', default: 'Secondary Audio Stream' },
                enabled: { type: 'boolean', default: false },
                source: { type: 'string', default: 'system' },
                deviceId: { type: 'string', default: 'system-audio' },
                sampleRate: { type: 'number', default: 22050 },
                channels: { type: 'number', default: 1 },
                bitrate: { type: 'string', default: '64kbps' },
                codec: { type: 'string', default: 'aac' },
                format: { type: 'string', default: 'mp3' },
                quality: { type: 'string', default: 'low' },
                bufferSize: { type: 'string', default: '256KB' }
              }
            }
          }
        },
        streaming: {
          type: 'object',
          properties: {
            protocol: { type: 'string', default: 'rtmp' },
            serverUrl: { type: 'string', default: 'rtmp://localhost/live' },
            streamKey: { type: 'string', default: 'default-stream-key' },
            maxBitrate: { type: 'string', default: '8000kbps' },
            minBitrate: { type: 'string', default: '1000kbps' },
            adaptiveBitrate: { type: 'boolean', default: true },
            bufferTime: { type: 'string', default: '2s' },
            reconnectAttempts: { type: 'number', default: 3 },
            reconnectDelay: { type: 'number', default: 5000 }
          }
        },
        recording: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            format: { type: 'string', default: 'mp4' },
            quality: { type: 'string', default: 'high' },
            maxFileSize: { type: 'string', default: '2GB' },
            autoSplit: { type: 'boolean', default: true },
            splitDuration: { type: 'string', default: '1800s' },
            outputDir: { type: 'string', default: './recordings' },
            includeTimestamp: { type: 'boolean', default: true },
            includeMetadata: { type: 'boolean', default: true }
          }
        },
        broadcast: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: false },
            platform: { type: 'string', default: 'twitch' },
            channel: { type: 'string', default: 'default-channel' },
            delay: { type: 'number', default: 0 },
            maxViewers: { type: 'number', default: 0 },
            chatEnabled: { type: 'boolean', default: true },
            chatModeration: { type: 'boolean', default: true }
          }
        },
        processing: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            transcoding: { type: 'boolean', default: true },
            hardwareAcceleration: { type: 'boolean', default: true },
            maxConcurrentProcesses: { type: 'number', default: 2 },
            priority: { type: 'string', default: 'normal' },
            tempDir: { type: 'string', default: './temp/processing' }
          }
        },
        monitoring: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            metrics: { type: 'array', default: ['cpu', 'memory', 'network', 'disk'] },
            interval: { type: 'number', default: 1000 },
            alerts: { type: 'array', default: ['high-cpu', 'low-memory', 'network-loss'] },
            thresholds: {
              type: 'object',
              properties: {
                cpu: { type: 'number', default: 80 },
                memory: { type: 'number', default: 80 },
                disk: { type: 'number', default: 90 }
              }
            }
          }
        }
      }
    };

    return schemas[configType] || {};
  }

  // Validate a single field
  validateField(schema, value) {
    if (schema.type === 'boolean') {
      return typeof value === 'boolean' ? value : schema.default;
    } else if (schema.type === 'number') {
      return typeof value === 'number' ? value : schema.default;
    } else if (schema.type === 'string') {
      return typeof value === 'string' ? value : schema.default;
    } else if (schema.type === 'array') {
      return Array.isArray(value) ? value : schema.default;
    } else if (schema.type === 'object') {
      return typeof value === 'object' ? value : schema.default;
    }
    return schema.default;
  }

  // Get configuration
  getConfig(configType) {
    return this.configCache[configType] || this.getDefaultConfig(configType);
  }

  // Set configuration
  setConfig(configType, newConfig) {
    const validatedConfig = this.validateConfig(configType, newConfig);
    this.configCache[configType] = validatedConfig;
    
    // Save to file
    const filePath = path.join(this.configPath, this.configFiles[configType]);
    try {
      fs.writeFileSync(filePath, JSON.stringify(validatedConfig, null, 2));
      console.log(`Saved ${configType} config to ${filePath}`);
      return true;
    } catch (error) {
      console.error(`Error saving ${configType} config:`, error);
      return false;
    }
  }

  // Watch for config changes
  watchConfig(configType) {
    if (this.watchers[configType]) {
      this.watchers[configType].close();
    }

    const filePath = path.join(this.configPath, this.configFiles[configType]);
    
    this.watchers[configType] = fs.watch(filePath, (eventType, filename) => {
      if (eventType === 'change') {
        console.log(`Config file changed: ${filename}`);
        this.loadConfig(configType);
        // Emit event or callback for hot reload
        this.onConfigChange(configType);
      }
    });

    console.log(`Watching ${configType} config file for changes`);
  }

  // Event handler for config changes
  onConfigChange(configType) {
    console.log(`Config changed: ${configType}`);
    // Add custom event handling logic here
  }

  // Start hot reload for all configs
  startHotReload() {
    if (!this.configCache.main?.hotReload?.enabled) {
      console.log('Hot reload is disabled in config');
      return;
    }

    console.log('Starting hot reload...');
    
    // Watch all config files
    Object.keys(this.configFiles).forEach(configType => {
      this.watchConfig(configType);
    });

    // Set up interval check for additional monitoring
    setInterval(() => {
      // Additional monitoring logic can go here
    }, this.configCache.main.hotReload.interval);
  }

  // Stop hot reload
  stopHotReload() {
    console.log('Stopping hot reload...');
    Object.keys(this.watchers).forEach(configType => {
      this.watchers[configType].close();
    });
    this.watchers = {};
  }
}

// Export singleton instance
const configManager = new ConfigManager();
module.exports = configManager;