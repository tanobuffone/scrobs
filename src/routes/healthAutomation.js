const express = require('express');
const HealthScheduler = require('../middleware/healthScheduler');
const logger = require('../utils/logger');

class HealthAutomation {
    constructor() {
        this.healthScheduler = new HealthScheduler();
        this.router = express.Router();
        this.initializeRoutes();
        this.initializeAutomation();
    }

    initializeRoutes() {
        // Health automation endpoints
        this.router.get('/scheduled-tasks', this.getScheduledTasks.bind(this));
        this.router.post('/scheduled-tasks/schedule', this.scheduleCustomTask.bind(this));
        this.router.post('/scheduled-tasks/cancel', this.cancelScheduledTask.bind(this));
        this.router.post('/scheduled-tasks/cancel/all', this.cancelAllScheduledTasks.bind(this));
        this.router.post('/scheduled-tasks/reset', this.resetAllSchedules.bind(this));
        this.router.get('/status-summary', this.getSystemStatusSummary.bind(this));
        this.router.post('/health-checks/execute/all', this.executeAllHealthChecks.bind(this));
        this.router.post('/health-report/generate', this.generateHealthReport.bind(this));
        this.router.post('/health-report/save', this.saveHealthReport.bind(this));
        this.router.post('/health-report/load', this.loadHealthReport.bind(this));
        this.router.get('/metrics/history', this.getMetricsHistory.bind(this));
        this.router.post('/alerts/acknowledge/all', this.acknowledgeAllAlerts.bind(this));
        this.router.post('/alerts/cleanup', this.cleanupOldAlerts.bind(this));
    }

    initializeAutomation() {
        // Initialize health scheduler which sets up all default schedules
        // This is already done in the constructor of HealthScheduler
    }

    async getScheduledTasks(req, res) {
        try {
            const tasks = this.healthScheduler.getScheduledTasks();
            res.json({
                timestamp: new Date().toISOString(),
                scheduledTasks: tasks
            });
        } catch (error) {
            logger.error('Error getting scheduled tasks:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve scheduled tasks',
                timestamp: new Date().toISOString()
            });
        }
    }

    async scheduleCustomTask(req, res) {
        const { name, taskFunction, interval } = req.body;
        
        try {
            if (typeof taskFunction !== 'function') {
                return res.status(400).json({
                    error: 'taskFunction must be a function',
                    timestamp: new Date().toISOString()
                });
            }

            const intervalId = this.healthScheduler.scheduleCustomTask(name, taskFunction, interval);
            res.json({
                status: 'success',
                message: `Custom task ${name} scheduled with interval ${interval}ms`,
                intervalId,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error scheduling custom task:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to schedule custom task',
                timestamp: new Date().toISOString()
            });
        }
    }

    async cancelScheduledTask(req, res) {
        const { name } = req.body;
        
        try {
            const cancelled = this.healthScheduler.cancelScheduledTask(name);
            if (!cancelled) {
                return res.status(404).json({
                    error: `Scheduled task ${name} not found`,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Scheduled task ${name} cancelled`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error cancelling scheduled task:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to cancel scheduled task',
                timestamp: new Date().toISOString()
            });
        }
    }

    async cancelAllScheduledTasks(req, res) {
        try {
            const cancelledCount = this.healthScheduler.cancelAllScheduledTasks();
            res.json({
                status: 'success',
                message: `${cancelledCount} scheduled tasks cancelled`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error cancelling all scheduled tasks:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to cancel all scheduled tasks',
                timestamp: new Date().toISOString()
            });
        }
    }

    async resetAllSchedules(req, res) {
        try {
            this.healthScheduler.resetHealthCheckSchedules();
            res.json({
                status: 'success',
                message: 'All health check schedules reset',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error resetting all schedules:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to reset all schedules',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getSystemStatusSummary(req, res) {
        try {
            const summary = this.healthScheduler.getHealthStatusSummary();
            res.json({
                timestamp: new Date().toISOString(),
                ...summary
            });
        } catch (error) {
            logger.error('Error getting system status summary:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve system status summary',
                timestamp: new Date().toISOString()
            });
        }
    }

    async executeAllHealthChecks(req, res) {
        try {
            const result = await this.healthScheduler.executeAllHealthChecks();
            res.json({
                timestamp: new Date().toISOString(),
                ...result
            });
        } catch (error) {
            logger.error('Error executing all health checks:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to execute all health checks',
                timestamp: new Date().toISOString()
            });
        }
    }

    async generateHealthReport(req, res) {
        try {
            const report = await this.healthScheduler.getHealthReport();
            res.json({
                timestamp: new Date().toISOString(),
                report
            });
        } catch (error) {
            logger.error('Error generating health report:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to generate health report',
                timestamp: new Date().toISOString()
            });
        }
    }

    async saveHealthReport(req, res) {
        const { filePath } = req.body;
        
        try {
            const saved = await this.healthScheduler.saveHealthReport(filePath);
            if (!saved) {
                return res.status(500).json({
                    error: 'Failed to save health report',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health report saved to ${filePath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error saving health report:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to save health report',
                timestamp: new Date().toISOString()
            });
        }
    }

    async loadHealthReport(req, res) {
        const { filePath } = req.body;
        
        try {
            const loaded = await this.healthScheduler.loadHealthReport(filePath);
            if (!loaded) {
                return res.status(500).json({
                    error: 'Failed to load health report',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health report loaded from ${filePath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error loading health report:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to load health report',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getMetricsHistory(req, res) {
        try {
            const data = this.healthScheduler.healthController.healthCheck.getAllMonitoringData();
            const history = {};

            for (const [name, monitoring] of Object.entries(data)) {
                history[name] = {
                    statusHistory: monitoring.history.map(entry => ({
                        status: entry.status,
                        timestamp: entry.timestamp
                    })),
                    durationHistory: monitoring.history.map(entry =u003e ({
                        duration: entry.duration,
                        timestamp: entry.timestamp
                    }))
                };
            }

            res.json({
                timestamp: new Date().toISOString(),
                history
            });
        } catch (error) {
            logger.error('Error getting metrics history:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve metrics history',
                timestamp: new Date().toISOString()
            });
        }
    }

    async acknowledgeAllAlerts(req, res) {
        try {
            const alerts = this.healthScheduler.healthController.healthCheck.getAlerts(false);
            let acknowledgedCount = 0;
            
            for (const alert of alerts) {
                if (this.healthScheduler.healthController.healthCheck.acknowledgeAlert(alert.id)) {
                    acknowledgedCount++;
                }
            }
            
            res.json({
                status: 'success',
                message: `${acknowledgedCount} alerts acknowledged`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error acknowledging all alerts:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to acknowledge all alerts',
                timestamp: new Date().toISOString()
            });
        }
    }

    async cleanupOldAlerts(req, res) {
        try {
            const alerts = this.healthScheduler.healthController.healthCheck.getAlerts(true);
            const cutoffTime = Date.now() - 86400000; // 24 hours
            
            let cleanedCount = 0;
            
            for (const alert of alerts) {
                if (new Date(alert.timestamp).getTime() < cutoffTime) {
                    // Remove old acknowledged alerts
                    this.healthScheduler.healthController.healthCheck.alerts.delete(alert.id);
                    cleanedCount++;
                }
            }
            
            res.json({
                status: 'success',
                message: `${cleanedCount} old acknowledged alerts cleaned up`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error cleaning up old alerts:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to clean up old alerts',
                timestamp: new Date().toISOString()
            });
        }
    }

    getRouter() {
        return this.router;
    }
}

module.exports = HealthAutomation;