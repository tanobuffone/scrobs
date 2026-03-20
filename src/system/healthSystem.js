const HealthServer = require('./healthServer');
const logger = require('../utils/logger');

class HealthSystem {
    constructor() {
        this.healthServer = new HealthServer();
        this.healthCheck = this.healthServer.healthRouter.healthRoutes.healthController.healthCheck;
        this.healthScheduler = this.healthServer.healthRouter.healthRoutes.healthController.healthCheck;
        this.isRunning = false;
    }

    async start() {
        try {
            if (this.isRunning) {
                logger.warn('Health system is already running');
                return;
            }

            // Start the health server
            this.healthServer.startServer();
            this.isRunning = true;
            
            logger.info('Health system started successfully');
            
            // Initialize health checks
            await this.initializeHealthChecks();
            
            // Schedule all health checks
            this.scheduleAllHealthChecks();
            
            // Log initial system status
            const overview = this.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            logger.info(`System status: ${status} (${overview.healthy}/${overview.totalChecks} healthy checks)`);
            
            return {
                status: 'success',
                message: 'Health system started successfully',
                timestamp: new Date().toISOString(),
                systemStatus: status,
                healthyChecks: overview.healthy,
                totalChecks: overview.totalChecks
            };
            
        } catch (error) {
            logger.error('Error starting health system:', error);
            throw error;
        }
    }

    async stop() {
        try {
            if (!this.isRunning) {
                logger.warn('Health system is not running');
                return;
            }

            // Stop the health server
            await this.healthServer.stopServer();
            this.isRunning = false;
            
            logger.info('Health system stopped successfully');
            
            return {
                status: 'success',
                message: 'Health system stopped successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error stopping health system:', error);
            throw error;
        }
    }

    async restart() {
        try {
            await this.stop();
            await this.start();
            
            return {
                status: 'success',
                message: 'Health system restarted successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error restarting health system:', error);
            throw error;
        }
    }

    async initializeHealthChecks() {
        try {
            // System health check
            this.healthCheck.registerHealthCheck('system', async () => {
                return {
                    uptime: process.uptime(),
                    memory: process.memoryUsage(),
                    platform: process.platform,
                    arch: process.arch,
                    nodeVersion: process.version,
                    environment: process.env.NODE_ENV || 'development'
                };
            }, 30000);

            // Database health check
            this.healthCheck.registerHealthCheck('database', async () => {
                // This should be implemented based on your actual database
                // For now, return a mock healthy response
                return {
                    status: 'connected',
                    timestamp: new Date().toISOString(),
                    database: process.env.DB_NAME || 'default-db',
                    host: process.env.DB_HOST || 'localhost'
                };
            }, 60000);

            // File system health check
            this.healthCheck.registerHealthCheck('filesystem', async () => {
                try {
                    const testFile = './health-check-test.txt';
                    await require('fs').promises.writeFile(testFile, 'health check');
                    await require('fs').promises.unlink(testFile);
                    return { status: 'writable' };
                } catch (error) {
                    throw new Error('Filesystem not writable');
                }
            }, 120000);

            // Network health check
            this.healthCheck.registerHealthCheck('network', async () => {
                // This should be implemented based on your actual network requirements
                // For now, return a mock healthy response
                return {
                    status: 'connected',
                    timestamp: new Date().toISOString(),
                    externalServices: ['api.example.com', 'db.example.com']
                };
            }, 90000);

            // Service health checks
            this.healthCheck.registerHealthCheck('services', async () => {
                // Check if critical services are running
                // This should be implemented based on your actual services
                return {
                    streamManager: 'running',
                    userService: 'running',
                    postService: 'running',
                    deviceService: 'running'
                };
            }, 45000);

            // Custom health checks
            this.healthCheck.registerHealthCheck('custom', async () => {
                // Add your custom health checks here
                return {
                    status: 'healthy',
                    timestamp: new Date().toISOString(),
                    customMetrics: {
                        activeUsers: 42,
                        activeStreams: 7,
                        systemLoad: process.loadavg()[0]
                    }
                };
            }, 300000); // 5 minutes

            logger.info('Health checks initialized successfully');
            return {
                status: 'success',
                message: 'Health checks initialized successfully',
                timestamp: new Date().toISOString(),
                checks: [
                    'system',
                    'database',
                    'filesystem',
                    'network',
                    'services',
                    'custom'
                ]
            };
            
        } catch (error) {
            logger.error('Error initializing health checks:', error);
            throw error;
        }
    }

    scheduleAllHealthChecks() {
        try {
            this.healthCheck.scheduleAllHealthChecks();
            logger.info('All health checks scheduled');
            return {
                status: 'success',
                message: 'All health checks scheduled',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error scheduling all health checks:', error);
            throw error;
        }
    }

    async executeAllHealthChecks() {
        try {
            const results = await this.healthCheck.executeAllHealthChecks();
            
            const overview = this.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            return {
                status: 'success',
                message: `Executed all health checks - ${status}`,
                timestamp: new Date().toISOString(),
                results,
                overview,
                systemStatus: status
            };
        } catch (error) {
            logger.error('Error executing all health checks:', error);
            throw error;
        }
    }

    async getSystemStatus() {
        try {
            const overview = this.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            return {
                timestamp: new Date().toISOString(),
                status,
                overview
            };
        } catch (error) {
            logger.error('Error getting system status:', error);
            throw error;
        }
    }

    async getHealthReport() {
        try {
            const report = await this.healthCheck.exportHealthData();
            return {
                timestamp: new Date().toISOString(),
                report
            };
        } catch (error) {
            logger.error('Error generating health report:', error);
            throw error;
        }
    }

    async saveHealthReport(filePath) {
        try {
            const saved = await this.healthCheck.saveHealthData(filePath);
            if (!saved) {
                throw new Error('Failed to save health report');
            }
            
            return {
                status: 'success',
                message: `Health report saved to ${filePath}`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error saving health report:', error);
            throw error;
        }
    }

    async loadHealthReport(filePath) {
        try {
            const loaded = await this.healthCheck.loadHealthData(filePath);
            if (!loaded) {
                throw new Error('Failed to load health report');
            }
            
            return {
                status: 'success',
                message: `Health report loaded from ${filePath}`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error loading health report:', error);
            throw error;
        }
    }

    async acknowledgeAllAlerts() {
        try {
            const alerts = this.healthCheck.getAlerts(false);
            let acknowledgedCount = 0;
            
            for (const alert of alerts) {
                if (this.healthCheck.acknowledgeAlert(alert.id)) {
                    acknowledgedCount++;
                }
            }
            
            return {
                status: 'success',
                message: `${acknowledgedCount} alerts acknowledged`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error acknowledging all alerts:', error);
            throw error;
        }
    }

    async cleanupOldAlerts() {
        try {
            const alerts = this.healthCheck.getAlerts(true);
            const cutoffTime = Date.now() - 86400000; // 24 hours
            
            let cleanedCount = 0;
            
            for (const alert of alerts) {
                if (new Date(alert.timestamp).getTime() < cutoffTime) {
                    // Remove old acknowledged alerts
                    this.healthCheck.alerts.delete(alert.id);
                    cleanedCount++;
                }
            }
            
            return {
                status: 'success',
                message: `${cleanedCount} old acknowledged alerts cleaned up`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error cleaning up old alerts:', error);
            throw error;
        }
    }

    getHealthChecks() {
        return Array.from(this.healthCheck.healthChecks.keys());
    }

    getHealthCheckStatus(name) {
        return this.healthCheck.getHealthCheckStatus(name);
    }

    getMonitoringData(name) {
        return this.healthCheck.getMonitoringData(name);
    }

    getAlerts(acknowledged = null) {
        return this.healthCheck.getAlerts(acknowledged);
    }

    isSystemHealthy() {
        const overview = this.healthCheck.getSystemOverview();
        return overview.healthy === overview.totalChecks;
    }

    getSystemOverview() {
        return this.healthCheck.getSystemOverview();
    }

    getScheduledTasks() {
        // This would need to be implemented based on your actual scheduling system
        return [];
    }

    async backupSystemData(backupPath) {
        try {
            const saved = await this.healthCheck.saveHealthData(backupPath);
            if (!saved) {
                throw new Error('Failed to backup system data');
            }
            
            return {
                status: 'success',
                message: `System data backed up to ${backupPath}`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error backing up system data:', error);
            throw error;
        }
    }

    async restoreSystemData(backupPath) {
        try {
            const loaded = await this.healthCheck.loadHealthData(backupPath);
            if (!loaded) {
                throw new Error('Failed to restore system data');
            }
            
            return {
                status: 'success',
                message: `System data restored from ${backupPath}`,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error restoring system data:', error);
            throw error;
        }
    }

    getHealthServerPort() {
        return this.healthServer.getPort();
    }

    getHealthServerApp() {
        return this.healthServer.getApp();
    }
}

module.exports = HealthSystem;