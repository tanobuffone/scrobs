const express = require('express');
const HealthRouter = require('./routes/healthRouter');
const logger = require('../utils/logger');

class HealthServer {
    constructor() {
        this.app = express();
        this.healthRouter = new HealthRouter();
        this.port = process.env.HEALTH_PORT || 3001;
        this.initializeServer();
    }

    initializeServer() {
        this.setupMiddleware();
        this.setupRoutes();
        this.setupErrorHandling();
        this.startServer();
    }

    setupMiddleware() {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Health check middleware
        this.app.use('/healthy', (req, res, next) => {
            const overview = this.healthRouter.healthRoutes.healthController.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 200 : 503;
            res.status(status).json({
                status: status === 200 ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                ...overview
            });
        });

        // Health check middleware for load balancers
        this.app.use('/health', (req, res, next) => {
            const overview = this.healthRouter.healthRoutes.healthController.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 200 : 503;
            res.status(status).json({
                status: status === 200 ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                checks: overview.checks.filter(check => check.status !== 'healthy')
            });
        });
    }

    setupRoutes() {
        // Mount health router
        this.app.use('/health', this.healthRouter.getRouter());
        
        // Health check endpoints
        this.app.get('/', (req, res) => {
            res.json({
                service: 'Health Check System',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    health: '/health',
                    status: '/health/system/status',
                    metrics: '/health/system/metrics',
                    performance: '/health/system/performance',
                    logs: '/health/system/logs',
                    automation: '/health/automation'
                }
            });
        });

        // Health check status endpoint
        this.app.get('/status', (req, res) => {
            const overview = this.healthRouter.healthRoutes.healthController.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            
            res.json({
                timestamp: new Date().toISOString(),
                status,
                overview
            });
        });

        // Health check metrics endpoint
        this.app.get('/metrics', (req, res) => {
            const data = this.healthRouter.healthRoutes.healthController.healthCheck.getAllMonitoringData();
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
        });

        // Health check performance endpoint
        this.app.get('/performance', (req, res) => {
            const overview = this.healthRouter.healthRoutes.healthController.healthCheck.getSystemOverview();
            const performanceData = {
                timestamp: new Date().toISOString(),
                cpu: process.cpuUsage(),
                memory: process.memoryUsage(),
                uptime: process.uptime(),
                health: overview
            };

            res.json(performanceData);
        });

        // Health check logs endpoint
        this.app.get('/logs', (req, res) => {
            // This should be implemented based on your actual logging system
            // For now, return a mock response
            const recentLogs = [
                {
                    timestamp: new Date(Date.now() - 60000).toISOString(),
                    level: 'info',
                    message: 'Health check system started',
                    component: 'health'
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
        });

        // Health check alerts endpoint
        this.app.get('/alerts', (req, res) => {
            const acknowledged = req.query.acknowledged === 'true';
            const alerts = this.healthRouter.healthRoutes.healthController.healthCheck.getAlerts(acknowledged);
            res.json({
                timestamp: new Date().toISOString(),
                alerts
            });
        });

        // Health check report endpoint
        this.app.get('/report', async (req, res) => {
            try {
                const report = await this.healthRouter.healthRoutes.healthController.healthCheck.exportHealthData();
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
        });

        // Health check backup endpoint
        this.app.post('/backup', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const saved = await this.healthRouter.healthRoutes.healthController.healthCheck.saveHealthData(backupPath);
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
        });

        // Health check restore endpoint
        this.app.post('/restore', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const loaded = await this.healthRouter.healthRoutes.healthController.healthCheck.loadHealthData(backupPath);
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
        });

        // Health check documentation endpoint
        this.app.get('/docs', (req, res) => {
            res.json({
                service: 'Health Check System Documentation',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health/status',
                    metrics: '/health/metrics',
                    performance: '/health/performance',
                    logs: '/health/logs',
                    alerts: '/health/alerts',
                    report: '/health/report',
                    backup: '/health/backup',
                    restore: '/health/restore'
                },
                healthChecks: [
                    'system',
                    'database',
                    'filesystem',
                    'network',
                    'services'
                ],
                monitoring: {
                    interval: '30 seconds',
                    retention: 'last 100 checks',
                    alerts: 'unhealthy/unacknowledged'
                }
            });
        });
    }

    setupErrorHandling() {
        this.app.use((err, req, res, next) => {
            logger.error('Health server error:', err);
            res.status(500).json({
                status: 'error',
                error: 'Internal server error',
                timestamp: new Date().toISOString(),
                details: process.env.NODE_ENV === 'development' ? err.message : undefined
            });
        });

        this.app.use((req, res) => {
            res.status(404).json({
                status: 'error',
                error: 'Endpoint not found',
                timestamp: new Date().toISOString()
            });
        });
    }

    startServer() {
        this.app.listen(this.port, () => {
            logger.info(`Health check server running on port ${this.port}`);
            
            // Initialize health checks
            this.healthRouter.healthRoutes.healthController.initializeHealthChecks();
            
            // Log initial system status
            const overview = this.healthRouter.healthRoutes.healthController.healthCheck.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            logger.info(`Initial system status: ${status} (${overview.healthy}/${overview.totalChecks} healthy checks)`);
        });
    }

    stopServer() {
        return new Promise((resolve) => {
            this.app.close(() => {
                logger.info('Health check server stopped');
                resolve();
            });
        });
    }

    getApp() {
        return this.app;
    }

    getPort() {
        return this.port;
    }
}

module.exports = HealthServer;