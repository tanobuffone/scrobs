const HealthRoutes = require('./routes/health');
const logger = require('../utils/logger');

class HealthScheduler {
    constructor() {
        this.scheduledTasks = new Map();
        this.healthRoutes = new HealthRoutes();
        this.healthController = this.healthRoutes.healthController;
        this.healthCheck = this.healthController.healthCheck;
        this.initializeDefaultSchedules();
    }

    initializeDefaultSchedules() {
        // Schedule health checks based on their configured intervals
        this.scheduleAllConfiguredHealthChecks();

        // Schedule system monitoring tasks
        this.scheduleSystemMonitoring();

        // Schedule health data backup
        this.scheduleHealthDataBackup();

        // Schedule alert cleanup
        this.scheduleAlertCleanup();
    }

    scheduleAllConfiguredHealthChecks() {
        const checkNames = Array.from(this.healthCheck.healthChecks.keys());
        
        for (const name of checkNames) {
            const check = this.healthCheck.healthChecks.get(name);
            if (check && check.interval) {
                this.scheduleHealthCheck(name, check.interval);
            }
        }
    }

    scheduleHealthCheck(name, interval = null) {
        try {
            const intervalId = this.healthCheck.scheduleHealthCheck(name, interval);
            this.scheduledTasks.set(`health-check-${name}`, {
                type: 'health-check',
                name,
                intervalId,
                interval: interval || this.healthCheck.healthChecks.get(name).interval,
                scheduledAt: new Date()
            });
            
            logger.info(`Scheduled health check ${name} with interval ${interval || this.healthCheck.healthChecks.get(name).interval}ms`);
            return intervalId;
        } catch (error) {
            logger.error('Error scheduling health check:', error);
            throw error;
        }
    }

    scheduleSystemMonitoring() {
        // Monitor system health every 30 seconds
        const monitorInterval = 30000;
        const intervalId = setInterval(async () => {
            try {
                const overview = this.healthCheck.getSystemOverview();
                const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
                
                logger.info(`System ${status} - Healthy: ${overview.healthy}/${overview.totalChecks}`);
                
                // Log performance metrics
                const performanceData = {
                    timestamp: new Date().toISOString(),
                    cpu: process.cpuUsage(),
                    memory: process.memoryUsage(),
                    uptime: process.uptime()
                };
                
                logger.debug('System performance:', performanceData);
                
            } catch (error) {
                logger.error('Error in system monitoring:', error);
            }
        }, monitorInterval);

        this.scheduledTasks.set('system-monitoring', {
            type: 'system-monitoring',
            intervalId,
            interval: monitorInterval,
            scheduledAt: new Date()
        });
    }

    scheduleHealthDataBackup() {
        // Backup health data every hour
        const backupInterval = 3600000; // 1 hour
        const intervalId = setInterval(async () => {
            try {
                const backupPath = `./backups/health-data-${new Date().toISOString().split('T')[0]}.json`;
                const saved = await this.healthCheck.saveHealthData(backupPath);
                
                if (saved) {
                    logger.info(`Health data backed up to ${backupPath}`);
                } else {
                    logger.error('Failed to backup health data');
                }
                
            } catch (error) {
                logger.error('Error in health data backup:', error);
            }
        }, backupInterval);

        this.scheduledTasks.set('health-data-backup', {
            type: 'health-data-backup',
            intervalId,
            interval: backupInterval,
            scheduledAt: new Date()
        });
    }

    scheduleAlertCleanup() {
        // Clean up old alerts every 6 hours
        const cleanupInterval = 21600000; // 6 hours
        const intervalId = setInterval(async () => {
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
                
                if (cleanedCount > 0) {
                    logger.info(`Cleaned up ${cleanedCount} old acknowledged alerts`);
                }
                
            } catch (error) {
                logger.error('Error in alert cleanup:', error);
            }
        }, cleanupInterval);

        this.scheduledTasks.set('alert-cleanup', {
            type: 'alert-cleanup',
            intervalId,
            interval: cleanupInterval,
            scheduledAt: new Date()
        });
    }

    scheduleCustomTask(name, taskFunction, interval) {
        try {
            const intervalId = setInterval(async () => {
                try {
                    await taskFunction();
                } catch (error) {
                    logger.error('Error in custom scheduled task:', error);
                }
            }, interval);

            this.scheduledTasks.set(`custom-${name}`, {
                type: 'custom',
                name,
                intervalId,
                interval,
                scheduledAt: new Date()
            });
            
            logger.info(`Scheduled custom task ${name} with interval ${interval}ms`);
            return intervalId;
        } catch (error) {
            logger.error('Error scheduling custom task:', error);
            throw error;
        }
    }

    getScheduledTasks() {
        return Array.from(this.scheduledTasks.values());
    }

    getScheduledTask(name) {
        return this.scheduledTasks.get(name) || this.scheduledTasks.get(`health-check-${name}`);
    }

    cancelScheduledTask(name) {
        const task = this.getScheduledTask(name);
        if (task && task.intervalId) {
            clearInterval(task.intervalId);
            this.scheduledTasks.delete(task.type === 'health-check' ? `health-check-${name}` : name);
            logger.info(`Cancelled scheduled task ${name}`);
            return true;
        }
        return false;
    }

    cancelAllScheduledTasks() {
        let cancelledCount = 0;
        
        for (const [name, task] of this.scheduledTasks) {
            if (task.intervalId) {
                clearInterval(task.intervalId);
                cancelledCount++;
            }
        }
        
        this.scheduledTasks.clear();
        logger.info(`Cancelled all ${cancelledCount} scheduled tasks`);
        return cancelledCount;
    }

    resetHealthCheckSchedules() {
        this.cancelAllScheduledTasks();
        this.initializeDefaultSchedules();
        logger.info('Reset all health check schedules');
    }

    getHealthStatusSummary() {
        const overview = this.healthCheck.getSystemOverview();
        const scheduledTasks = this.getScheduledTasks();
        
        return {
            timestamp: new Date().toISOString(),
            systemStatus: overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy',
            overview,
            scheduledTasksCount: scheduledTasks.length,
            scheduledTasks
        };
    }

    async executeAllHealthChecks() {
        try {
            const results = await this.healthCheck.executeAllHealthChecks();
            return {
                timestamp: new Date().toISOString(),
                results
            };
        } catch (error) {
            logger.error('Error executing all health checks:', error);
            throw error;
        }
    }

    async getHealthReport() {
        try {
            const overview = this.healthCheck.getSystemOverview();
            const monitoringData = this.healthCheck.getAllMonitoringData();
            const alerts = this.healthCheck.getAlerts(false);
            const scheduledTasks = this.getScheduledTasks();
            
            return {
                timestamp: new Date().toISOString(),
                systemStatus: overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy',
                overview,
                monitoringData,
                alerts,
                scheduledTasks
            };
        } catch (error) {
            logger.error('Error generating health report:', error);
            throw error;
        }
    }

    async saveHealthReport(filePath) {
        try {
            const report = await this.getHealthReport();
            const reportData = JSON.stringify(report, null, 2);
            
            await require('fs').promises.writeFile(filePath, reportData);
            logger.info(`Health report saved to ${filePath}`);
            return true;
        } catch (error) {
            logger.error('Error saving health report:', error);
            return false;
        }
    }

    async loadHealthReport(filePath) {
        try {
            const reportData = await require('fs').promises.readFile(filePath, 'utf8');
            const report = JSON.parse(reportData);
            
            // Restore monitoring data
            if (report.monitoringData) {
                for (const [name, monitoring] of Object.entries(report.monitoringData)) {
                    this.healthCheck.monitoringData.set(name, monitoring);
                }
            }
            
            // Restore health check statuses
            if (report.overview && report.overview.checks) {
                for (const check of report.overview.checks) {
                    if (this.healthCheck.healthChecks.has(check.name)) {
                        const existingCheck = this.healthCheck.healthChecks.get(check.name);
                        existingCheck.status = check.status;
                        existingCheck.lastCheck = check.lastCheck;
                        existingCheck.lastDuration = check.lastDuration;
                        existingCheck.lastResult = check.lastResult;
                    }
                }
            }
            
            logger.info(`Health report loaded from ${filePath}`);
            return true;
        } catch (error) {
            logger.error('Error loading health report:', error);
            return false;
        }
    }
}

module.exports = HealthScheduler;