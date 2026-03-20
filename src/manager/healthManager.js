const express = require('express');
const HealthSystem = require('../system/healthSystem');
const logger = require('../utils/logger');

class HealthManager {
    constructor() {
        this.healthSystem = new HealthSystem();
        this.app = express();
        this.port = process.env.HEALTH_MANAGER_PORT || 3002;
        this.initializeManager();
    }

    initializeManager() {
        this.setupMiddleware();
        this.setupRoutes();
        this.setupErrorHandling();
        this.startManager();
    }

    setupMiddleware() {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Health manager middleware
        this.app.use('/health-manager', (req, res, next) => {
            res.json({
                service: 'Health Manager',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-manager/status',
                    start: '/health-manager/start',
                    stop: '/health-manager/stop',
                    restart: '/health-manager/restart',
                    health: '/health-manager/health',
                    report: '/health-manager/report',
                    alerts: '/health-manager/alerts'
                }
            });
        });
    }

    setupRoutes() {
        // Health manager endpoints
        this.app.get('/', (req, res) => {
            res.json({
                service: 'Health Manager',
                version: '1.0.0',
                status: this.healthSystem.isRunning ? 'running' : 'stopped',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-manager/status',
                    start: '/health-manager/start',
                    stop: '/health-manager/stop',
                    restart: '/health-manager/restart',
                    health: '/health-manager/health',
                    report: '/health-manager/report',
                    alerts: '/health-manager/alerts'
                }
            });
        });

        // Health manager status endpoint
        this.app.get('/status', (req, res) => {
            res.json({
                timestamp: new Date().toISOString(),
                running: this.healthSystem.isRunning,
                healthServerPort: this.healthSystem.getHealthServerPort(),
                healthChecks: this.healthSystem.getHealthChecks(),
                systemHealthy: this.healthSystem.isSystemHealthy()
            });
        });

        // Health manager start endpoint
        this.app.post('/start', async (req, res) => {
            try {
                const result = await this.healthSystem.start();
                res.json(result);
            } catch (error) {
                logger.error('Error starting health manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to start health manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager stop endpoint
        this.app.post('/stop', async (req, res) => {
            try {
                const result = await this.healthSystem.stop();
                res.json(result);
            } catch (error) {
                logger.error('Error stopping health manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to stop health manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager restart endpoint
        this.app.post('/restart', async (req, res) => {
            try {
                const result = await this.healthSystem.restart();
                res.json(result);
            } catch (error) {
                logger.error('Error restarting health manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restart health manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager health endpoint
        this.app.get('/health', async (req, res) => {
            try {
                const overview = this.healthSystem.getSystemOverview();
                const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
                
                res.json({
                    timestamp: new Date().toISOString(),
                    status,
                    overview
                });
            } catch (error) {
                logger.error('Error getting health manager health:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health manager health',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager report endpoint
        this.app.get('/report', async (req, res) => {
            try {
                const report = await this.healthSystem.getHealthReport();
                res.json({
                    timestamp: new Date().toISOString(),
                    report
                });
            } catch (error) {
                logger.error('Error generating health manager report:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to generate health manager report',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager alerts endpoint
        this.app.get('/alerts', async (req, res) => {
            try {
                const acknowledged = req.query.acknowledged === 'true';
                const alerts = this.healthSystem.getAlerts(acknowledged);
                res.json({
                    timestamp: new Date().toISOString(),
                    alerts
                });
            } catch (error) {
                logger.error('Error getting health manager alerts:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health manager alerts',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager backup endpoint
        this.app.post('/backup', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const result = await this.healthSystem.backupSystemData(backupPath);
                res.json(result);
            } catch (error) {
                logger.error('Error backing up health manager data:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to backup health manager data',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager restore endpoint
        this.app.post('/restore', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const result = await this.healthSystem.restoreSystemData(backupPath);
                res.json(result);
            } catch (error) {
                logger.error('Error restoring health manager data:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restore health manager data',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health manager documentation endpoint
        this.app.get('/docs', (req, res) => {
            res.json({
                service: 'Health Manager Documentation',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-manager/status',
                    start: '/health-manager/start',
                    stop: '/health-manager/stop',
                    restart: '/health-manager/restart',
                    health: '/health-manager/health',
                    report: '/health-manager/report',
                    alerts: '/health-manager/alerts',
                    backup: '/health-manager/backup',
                    restore: '/health-manager/restore'
                },
                healthChecks: [
                    'system',
                    'database',
                    'filesystem',
                    'network',
                    'services',
                    'custom'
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
            logger.error('Health manager error:', err);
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

    startManager() {
        this.app.listen(this.port, () => {
            logger.info(`Health manager running on port ${this.port}`);
            
            // Log initial health manager status
            const overview = this.healthSystem.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            logger.info(`Health manager status: ${status} (${overview.healthy}/${overview.totalChecks} healthy checks)`);
        });
    }

    stopManager() {
        return new Promise((resolve) => {
            this.app.close(() => {
                logger.info('Health manager stopped');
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

module.exports = HealthManager;