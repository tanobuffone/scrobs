const express = require('express');
const HealthController = require('../controllers/healthController');
const logger = require('../utils/logger');

class HealthRoutes {
    constructor() {
        this.healthController = new HealthController();
        this.router = express.Router();
        this.initializeRoutes();
    }

    initializeRoutes() {
        // Health check endpoints
        this.router.use('/', this.healthController.getRouter());

        // Additional monitoring endpoints
        this.router.get('/metrics', this.getMetrics.bind(this));
        this.router.get('/performance', this.getPerformance.bind(this));
        this.router.get('/logs', this.getRecentLogs.bind(this));
        this.router.post('/checks/:name/execute', this.executeHealthCheck.bind(this));
        this.router.post('/checks/schedule', this.scheduleHealthCheck.bind(this));
        this.router.post('/checks/schedule/all', this.scheduleAllHealthChecks.bind(this));
        this.router.post('/checks/schedule/reset', this.resetHealthCheckSchedules.bind(this));
        this.router.get('/status', this.getSystemStatus.bind(this));
        this.router.post('/alerts/acknowledge/all', this.acknowledgeAllAlerts.bind(this));
        this.router.get('/alerts/unacknowledged', this.getUnacknowledgedAlerts.bind(this));
        this.router.post('/data/backup', this.backupHealthData.bind(this));
        this.router.post('/data/restore', this.restoreHealthData.bind(this));
    }

    async getMetrics(req, res) {
        try {
            const data = this.healthController.healthCheck.getAllMonitoringData();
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

            res.json({
                timestamp: new Date().toISOString(),
                metrics
            });
        } catch (error) {
            logger.error('Error getting metrics:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve metrics',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getPerformance(req, res) {
        try {
            const overview = this.healthController.healthCheck.getSystemOverview();
            const performanceData = {
                timestamp: new Date().toISOString(),
                cpu: process.cpuUsage(),
                memory: process.memoryUsage(),
                uptime: process.uptime(),
                health: overview
            };

            res.json(performanceData);
        } catch (error) {
            logger.error('Error getting performance data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve performance data',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getRecentLogs(req, res) {
        try {
            // This should be implemented based on your actual logging system
            // For now, return a mock response
            const recentLogs = [
                {
                    timestamp: new Date(Date.now() - 60000).toISOString(),
                    level: 'info',
                    message: 'System started successfully',
                    component: 'system'
                },
                {
                    timestamp: new Date(Date.now() - 30000).toISOString(),
                    level: 'debug',
                    message: 'Health check executed',
                    component: 'health'
                }
            ];

            res.json({
                timestamp: new Date().toISOString(),
                logs: recentLogs
            });
        } catch (error) {
            logger.error('Error getting recent logs:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve recent logs',
                timestamp: new Date().toISOString()
            });
        }
    }

    async executeHealthCheck(req, res) {
        const { name } = req.params;
        
        try {
            const result = await this.healthController.healthCheck.executeHealthCheck(name);
            res.json({
                timestamp: new Date().toISOString(),
                ...result
            });
        } catch (error) {
            logger.error('Error executing health check:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to execute health check',
                timestamp: new Date().toISOString()
            });
        }
    }

    async scheduleHealthCheck(req, res) {
        const { name } = req.params;
        const { interval } = req.body;
        
        try {
            const intervalId = this.healthController.healthCheck.scheduleHealthCheck(name, interval);
            res.json({
                status: 'success',
                message: `Health check ${name} scheduled with interval ${interval}ms`,
                intervalId,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error scheduling health check:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to schedule health check',
                timestamp: new Date().toISOString()
            });
        }
    }

    async scheduleAllHealthChecks(req, res) {
        try {
            this.healthController.healthCheck.scheduleAllHealthChecks();
            res.json({
                status: 'success',
                message: 'All health checks scheduled',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error scheduling all health checks:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to schedule all health checks',
                timestamp: new Date().toISOString()
            });
        }
    }

    async resetHealthCheckSchedules(req, res) {
        try {
            const checkNames = Array.from(this.healthController.healthCheck.healthChecks.keys());
            
            for (const name of checkNames) {
                if (this.healthController.healthCheck.scheduledChecks.has(name)) {
                    clearInterval(this.healthController.healthCheck.scheduledChecks.get(name));
                    this.healthController.healthCheck.scheduledChecks.delete(name);
                }
            }
            
            res.json({
                status: 'success',
                message: 'All health check schedules reset',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error resetting health check schedules:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to reset health check schedules',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getSystemStatus(req, res) {
        try {
            const overview = this.healthController.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            res.json({
                timestamp: new Date().toISOString(),
                status,
                overview
            });
        } catch (error) {
            logger.error('Error getting system status:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve system status',
                timestamp: new Date().toISOString()
            });
        }
    }

    async acknowledgeAllAlerts(req, res) {
        try {
            const alerts = this.healthController.healthCheck.getAlerts(false);
            let acknowledgedCount = 0;
            
            for (const alert of alerts) {
                if (this.healthController.healthCheck.acknowledgeAlert(alert.id)) {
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

    async getUnacknowledgedAlerts(req, res) {
        try {
            const alerts = this.healthController.healthCheck.getAlerts(false);
            res.json({
                timestamp: new Date().toISOString(),
                alerts
            });
        } catch (error) {
            logger.error('Error getting unacknowledged alerts:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve unacknowledged alerts',
                timestamp: new Date().toISOString()
            });
        }
    }

    async backupHealthData(req, res) {
        const { backupPath } = req.body;
        
        try {
            const saved = await this.healthController.healthCheck.saveHealthData(backupPath);
            if (!saved) {
                return res.status(500).json({
                    error: 'Failed to backup health data',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health data backed up to ${backupPath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error backing up health data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to backup health data',
                timestamp: new Date().toISOString()
            });
        }
    }

    async restoreHealthData(req, res) {
        const { backupPath } = req.body;
        
        try {
            const loaded = await this.healthController.healthCheck.loadHealthData(backupPath);
            if (!loaded) {
                return res.status(500).json({
                    error: 'Failed to restore health data',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health data restored from ${backupPath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error restoring health data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to restore health data',
                timestamp: new Date().toISOString()
            });
        }
    }

    getRouter() {
        return this.router;
    }
}

module.exports = HealthRoutes;