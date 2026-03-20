const HealthManager = require('../manager/healthManager');
const logger = require('../utils/logger');

class HealthOrchestrator {
    constructor() {
        this.healthManager = new HealthManager();
        this.healthSystem = this.healthManager.healthSystem;
        this.isRunning = false;
        this.healthChecks = [
            'system',
            'database',
            'filesystem',
            'network',
            'services',
            'custom'
        ];
    }

    async start() {
        try {
            if (this.isRunning) {
                logger.warn('Health orchestrator is already running');
                return;
            }

            // Start the health manager
            await this.startHealthManager();
            this.isRunning = true;
            
            logger.info('Health orchestrator started successfully');
            
            return {
                status: 'success',
                message: 'Health orchestrator started successfully',
                timestamp: new Date().toISOString(),
                managerPort: this.healthManager.getPort(),
                healthServerPort: this.healthSystem.getHealthServerPort()
            };
            
        } catch (error) {
            logger.error('Error starting health orchestrator:', error);
            throw error;
        }
    }

    async stop() {
        try {
            if (!this.isRunning) {
                logger.warn('Health orchestrator is not running');
                return;
            }

            // Stop the health manager
            await this.stopHealthManager();
            this.isRunning = false;
            
            logger.info('Health orchestrator stopped successfully');
            
            return {
                status: 'success',
                message: 'Health orchestrator stopped successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error stopping health orchestrator:', error);
            throw error;
        }
    }

    async restart() {
        try {
            await this.stop();
            await this.start();
            
            return {
                status: 'success',
                message: 'Health orchestrator restarted successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error restarting health orchestrator:', error);
            throw error;
        }
    }

    async startHealthManager() {
        try {
            // Start the health manager
            this.healthManager.startManager();
            
            // Start the health system
            await this.healthSystem.start();
            
            logger.info('Health manager and system started successfully');
            return {
                status: 'success',
                message: 'Health manager and system started successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error starting health manager:', error);
            throw error;
        }
    }

    async stopHealthManager() {
        try {
            // Stop the health system
            await this.healthSystem.stop();
            
            // Stop the health manager
            await this.healthManager.stopManager();
            
            logger.info('Health manager and system stopped successfully');
            return {
                status: 'success',
                message: 'Health manager and system stopped successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error stopping health manager:', error);
            throw error;
        }
    }

    async executeAllHealthChecks() {
        try {
            const result = await this.healthSystem.executeAllHealthChecks();
            
            const overview = this.healthSystem.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            return {
                status: 'success',
                message: `Executed all health checks - ${status}`,
                timestamp: new Date().toISOString(),
                results: result.results,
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
            const overview = this.healthSystem.getSystemOverview();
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
            const report = await this.healthSystem.getHealthReport();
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
            const result = await this.healthSystem.saveHealthReport(filePath);
            return result;
        } catch (error) {
            logger.error('Error saving health report:', error);
            throw error;
        }
    }

    async loadHealthReport(filePath) {
        try {
            const result = await this.healthSystem.loadHealthReport(filePath);
            return result;
        } catch (error) {
            logger.error('Error loading health report:', error);
            throw error;
        }
    }

    async acknowledgeAllAlerts() {
        try {
            const result = await this.healthSystem.acknowledgeAllAlerts();
            return result;
        } catch (error) {
            logger.error('Error acknowledging all alerts:', error);
            throw error;
        }
    }

    async cleanupOldAlerts() {
        try {
            const result = await this.healthSystem.cleanupOldAlerts();
            return result;
        } catch (error) {
            logger.error('Error cleaning up old alerts:', error);
            throw error;
        }
    }

    getHealthChecks() {
        return this.healthChecks;
    }

    getHealthCheckStatus(name) {
        return this.healthSystem.getHealthCheckStatus(name);
    }

    getMonitoringData(name) {
        return this.healthSystem.getMonitoringData(name);
    }

    getAlerts(acknowledged = null) {
        return this.healthSystem.getAlerts(acknowledged);
    }

    isSystemHealthy() {
        return this.healthSystem.isSystemHealthy();
    }

    getSystemOverview() {
        return this.healthSystem.getSystemOverview();
    }

    getScheduledTasks() {
        return this.healthSystem.getScheduledTasks();
    }

    async backupSystemData(backupPath) {
        try {
            const result = await this.healthSystem.backupSystemData(backupPath);
            return result;
        } catch (error) {
            logger.error('Error backing up system data:', error);
            throw error;
        }
    }

    async restoreSystemData(backupPath) {
        try {
            const result = await this.healthSystem.restoreSystemData(backupPath);
            return result;
        } catch (error) {
            logger.error('Error restoring system data:', error);
            throw error;
        }
    }

    getHealthManagerPort() {
        return this.healthManager.getPort();
    }

    getHealthServerPort() {
        return this.healthSystem.getHealthServerPort();
    }

    getHealthManagerApp() {
        return this.healthManager.getApp();
    }

    getHealthServerApp() {
        return this.healthSystem.getHealthServerApp();
    }

    async startAll() {
        try {
            await this.start();
            
            // Initialize health checks
            await this.healthSystem.initializeHealthChecks();
            
            // Schedule all health checks
            this.healthSystem.scheduleAllHealthChecks();
            
            logger.info('All health components started successfully');
            
            return {
                status: 'success',
                message: 'All health components started successfully',
                timestamp: new Date().toISOString(),
                managerPort: this.getHealthManagerPort(),
                healthServerPort: this.getHealthServerPort()
            };
            
        } catch (error) {
            logger.error('Error starting all health components:', error);
            throw error;
        }
    }

    async stopAll() {
        try {
            await this.stop();
            
            logger.info('All health components stopped successfully');
            
            return {
                status: 'success',
                message: 'All health components stopped successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error stopping all health components:', error);
            throw error;
        }
    }

    async restartAll() {
        try {
            await this.stopAll();
            await this.startAll();
            
            return {
                status: 'success',
                message: 'All health components restarted successfully',
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            logger.error('Error restarting all health components:', error);
            throw error;
        }
    }

    async getHealthStatus() {
        try {
            const overview = this.healthSystem.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            return {
                timestamp: new Date().toISOString(),
                status,
                overview,
                managerPort: this.getHealthManagerPort(),
                healthServerPort: this.getHealthServerPort(),
                running: this.isRunning
            };
        } catch (error) {
            logger.error('Error getting health status:', error);
            throw error;
        }
    }

    async getHealthMetrics() {
        try {
            const data = this.healthSystem.getMonitoringData();
            const metrics = {};

            for (const [name, monitoring] of Object.entries(data)) {
                if (monitoring.history.length > 0) {
                    const latest = monitoring.history[monitoring.history.length - 1];
                    metrics[name] = {
                        status: latest.status,
                        duration: latest.duration,
                        timestamp: latest.timestamp
                    };
                }
            }

            return {
                timestamp: new Date().toISOString(),
                metrics
            };
        } catch (error) {
            logger.error('Error getting health metrics:', error);
            throw error;
        }
    }

    async getHealthPerformance() {
        try {
            const overview = this.healthSystem.getSystemOverview();
            const performanceData = {
                timestamp: new Date().toISOString(),
                cpu: process.cpuUsage(),
                memory: process.memoryUsage(),
                uptime: process.uptime(),
                health: overview
            };

            return performanceData;
        } catch (error) {
            logger.error('Error getting health performance:', error);
            throw error;
        }
    }

    async getHealthLogs() {
        try {
            // This should be implemented based on your actual logging system
            // For now, return a mock response
            const recentLogs = [
                {
                    timestamp: new Date(Date.now() - 60000).toISOString(),
                    level: 'info',
                    message: 'Health orchestrator started',
                    component: 'orchestrator'
                },
                {
                    timestamp: new Date(Date.now() - 30000).toISOString(),
                    level: 'debug',
                    message: 'Health check executed',
                    component: 'health'
                }
            ];

            return {
                timestamp: new Date().toISOString(),
                logs: recentLogs
            };
        } catch (error) {
            logger.error('Error getting health logs:', error);
            throw error;
        }
    }

    async getHealthAlerts() {
        try {
            const alerts = this.healthSystem.getAlerts();
            return {
                timestamp: new Date().toISOString(),
                alerts
            };
        } catch (error) {
            logger.error('Error getting health alerts:', error);
            throw error;
        }
    }

    async getHealthReport() {
        try {
            const report = await this.healthSystem.getHealthReport();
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
            const result = await this.healthSystem.saveHealthReport(filePath);
            return result;
        } catch (error) {
            logger.error('Error saving health report:', error);
            throw error;
        }
    }

    async loadHealthReport(filePath) {
        try {
            const result = await this.healthSystem.loadHealthReport(filePath);
            return result;
        } catch (error) {
            logger.error('Error loading health report:', error);
            throw error;
        }
    }

    async acknowledgeHealthAlerts() {
        try {
            const result = await this.healthSystem.acknowledgeAllAlerts();
            return result;
        } catch (error) {
            logger.error('Error acknowledging health alerts:', error);
            throw error;
        }
    }

    async cleanupHealthAlerts() {
        try {
            const result = await this.healthSystem.cleanupOldAlerts();
            return result;
        } catch (error) {
            logger.error('Error cleaning up health alerts:', error);
            throw error;
        }
    }

    getHealthOrchestratorStatus() {
        return {
            running: this.isRunning,
            managerPort: this.getHealthManagerPort(),
            healthServerPort: this.getHealthServerPort(),
            healthChecks: this.getHealthChecks(),
            systemHealthy: this.isSystemHealthy()
        };
    }
}

module.exports = HealthOrchestrator;