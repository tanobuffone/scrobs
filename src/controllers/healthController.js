const express = require('express');
const HealthCheck = require('../middleware/healthCheck');
const logger = require('../utils/logger');

class HealthController {
    constructor() {
        this.healthCheck = new HealthCheck();
        this.router = express.Router();
        this.initializeRoutes();
        this.initializeHealthChecks();
    }

    initializeRoutes() {
        this.router.get('/', this.getSystemHealth.bind(this));
        this.router.get('/checks', this.getAllHealthChecks.bind(this));
        this.router.get('/checks/:name', this.getHealthCheck.bind(this));
        this.router.get('/monitoring', this.getMonitoringData.bind(this));
        this.router.get('/overview', this.getSystemOverview.bind(this));
        this.router.get('/alerts', this.getAlerts.bind(this));
        this.router.post('/alerts/:id/acknowledge', this.acknowledgeAlert.bind(this));
        this.router.get('/data', this.exportHealthData.bind(this));
        this.router.post('/data/save', this.saveHealthData.bind(this));
        this.router.post('/data/load', this.loadHealthData.bind(this));
    }

    initializeHealthChecks() {
        // System health checks
        this.healthCheck.registerHealthCheck('system', async () => {
            return {
                uptime: process.uptime(),
                memory: process.memoryUsage(),
                platform: process.platform,
                arch: process.arch,
                nodeVersion: process.version
            };
        }, 30000);

        // Database health check
        this.healthCheck.registerHealthCheck('database', async () => {
            // This should be implemented based on your actual database
            // For now, return a mock healthy response
            return {
                status: 'connected',
                timestamp: new Date().toISOString()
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
                timestamp: new Date().toISOString()
            };
        }, 90000);

        // Service health checks
        this.healthCheck.registerHealthCheck('services', async () => {
            // Check if critical services are running
            // This should be implemented based on your actual services
            return {
                streamManager: 'running',
                userService: 'running',
                postService: 'running'
            };
        }, 45000);

        // Start scheduled health checks
        this.healthCheck.scheduleAllHealthChecks();
    }

    async getSystemHealth(req, res) {
        try {
            const overview = this.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 200 : 503;
            
            res.status(status).json({
                status: status === 200 ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                ...overview
            });
        } catch (error) {
            logger.error('Error getting system health:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve system health',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAllHealthChecks(req, res) {
        try {
            const checks = this.healthCheck.getAllHealthCheckStatuses();
            res.json({
                timestamp: new Date().toISOString(),
                checks
            });
        } catch (error) {
            logger.error('Error getting all health checks:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve health checks',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getHealthCheck(req, res) {
        const { name } = req.params;
        
        try {
            const status = this.healthCheck.getHealthCheckStatus(name);
            if (!status) {
                return res.status(404).json({
                    error: `Health check ${name} not found`,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                timestamp: new Date().toISOString(),
                ...status
            });
        } catch (error) {
            logger.error('Error getting health check:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve health check',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getMonitoringData(req, res) {
        try {
            const data = this.healthCheck.getAllMonitoringData();
            res.json({
                timestamp: new Date().toISOString(),
                monitoringData: data
            });
        } catch (error) {
            logger.error('Error getting monitoring data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve monitoring data',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getSystemOverview(req, res) {
        try {
            const overview = this.healthCheck.getSystemOverview();
            res.json({
                timestamp: new Date().toISOString(),
                ...overview
            });
        } catch (error) {
            logger.error('Error getting system overview:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve system overview',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAlerts(req, res) {
        try {
            const acknowledged = req.query.acknowledged === 'true';
            const alerts = this.healthCheck.getAlerts(acknowledged);
            res.json({
                timestamp: new Date().toISOString(),
                alerts
            });
        } catch (error) {
            logger.error('Error getting alerts:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to retrieve alerts',
                timestamp: new Date().toISOString()
            });
        }
    }

    async acknowledgeAlert(req, res) {
        const { id } = req.params;
        
        try {
            const acknowledged = this.healthCheck.acknowledgeAlert(id);
            if (!acknowledged) {
                return res.status(404).json({
                    error: `Alert ${id} not found`,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Alert ${id} acknowledged`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error acknowledging alert:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to acknowledge alert',
                timestamp: new Date().toISOString()
            });
        }
    }

    async exportHealthData(req, res) {
        try {
            const data = this.healthCheck.exportHealthData();
            res.json({
                timestamp: new Date().toISOString(),
                data
            });
        } catch (error) {
            logger.error('Error exporting health data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to export health data',
                timestamp: new Date().toISOString()
            });
        }
    }

    async saveHealthData(req, res) {
        const { filePath } = req.body;
        
        try {
            const saved = await this.healthCheck.saveHealthData(filePath);
            if (!saved) {
                return res.status(500).json({
                    error: 'Failed to save health data',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health data saved to ${filePath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error saving health data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to save health data',
                timestamp: new Date().toISOString()
            });
        }
    }

    async loadHealthData(req, res) {
        const { filePath } = req.body;
        
        try {
            const loaded = await this.healthCheck.loadHealthData(filePath);
            if (!loaded) {
                return res.status(500).json({
                    error: 'Failed to load health data',
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                status: 'success',
                message: `Health data loaded from ${filePath}`,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            logger.error('Error loading health data:', error);
            res.status(500).json({
                status: 'error',
                error: 'Failed to load health data',
                timestamp: new Date().toISOString()
            });
        }
    }

    getRouter() {
        return this.router;
    }
}

module.exports = HealthController;