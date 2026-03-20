const HealthSystemOrchestrator = require('../orchestrator/healthSystemOrchestrator');
const logger = require('../utils/logger');

class HealthSystemController {
    constructor() {
        this.healthSystemOrchestrator = new HealthSystemOrchestrator();
        this.app = express();
        this.port = process.env.HEALTH_SYSTEM_PORT || 3003;
        this.initializeController();
    }

    initializeController() {
        this.setupMiddleware();
        this.setupRoutes();
        this.setupErrorHandling();
        this.startController();
    }

    setupMiddleware() {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Health system controller middleware
        this.app.use('/health-system', (req, res, next) => {
            res.json({
                service: 'Health System Controller',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system/status',
                    start: '/health-system/start',
                    stop: '/health-system/stop',
                    restart: '/health-system/restart',
                    health: '/health-system/health',
                    report: '/health-system/report',
                    alerts: '/health-system/alerts'
                }
            });
        });
    }

    setupRoutes() {
        // Health system controller endpoints
        this.app.get('/', (req, res) => {
            res.json({
                service: 'Health System Controller',
                version: '1.0.0',
                status: this.healthSystemOrchestrator.isRunning ? 'running' : 'stopped',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system/status',
                    start: '/health-system/start',
                    stop: '/health-system/stop',
                    restart: '/health-system/restart',
                    health: '/health-system/health',
                    report: '/health-system/report',
                    alerts: '/health-system/alerts'
                }
            });
        });

        // Health system controller status endpoint
        this.app.get('/status', (req, res) => {
            res.json({
                timestamp: new Date().toISOString(),
                running: this.healthSystemOrchestrator.isRunning,
                healthManagerPort: this.healthSystemOrchestrator.getHealthManagerPort(),
                healthServerPort: this.healthSystemOrchestrator.getHealthServerPort(),
                healthChecks: this.healthSystemOrchestrator.getHealthChecks(),
                systemHealthy: this.healthSystemOrchestrator.isSystemHealthy()
            });
        });

        // Health system controller start endpoint
        this.app.post('/start', async (req, res) => {
            try {
                const result = await this.healthSystemOrchestrator.start();
                res.json(result);
            } catch (error) {
                logger.error('Error starting health system controller:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to start health system controller',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller stop endpoint
        this.app.post('/stop', async (req, res) => {
            try {
                const result = await this.healthSystemOrchestrator.stop();
                res.json(result);
            } catch (error) {
                logger.error('Error stopping health system controller:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to stop health system controller',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller restart endpoint
        this.app.post('/restart', async (req, res) => {
            try {
                const result = await this.healthSystemOrchestrator.restart();
                res.json(result);
            } catch (error) {
                logger.error('Error restarting health system controller:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restart health system controller',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller health endpoint
        this.app.get('/health', async (req, res) => {
            try {
                const overview = this.healthSystemOrchestrator.getSystemOverview();
                const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
                
                res.json({
                    timestamp: new Date().toISOString(),
                    status,
                    overview
                });
            } catch (error) {
                logger.error('Error getting health system controller health:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system controller health',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller report endpoint
        this.app.get('/report', async (req, res) => {
            try {
                const report = await this.healthSystemOrchestrator.getHealthReport();
                res.json({
                    timestamp: new Date().toISOString(),
                    report
                });
            } catch (error) {
                logger.error('Error generating health system controller report:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to generate health system controller report',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller alerts endpoint
        this.app.get('/alerts', async (req, res) => {
            try {
                const acknowledged = req.query.acknowledged === 'true';
                const alerts = this.healthSystemOrchestrator.getAlerts(acknowledged);
                res.json({
                    timestamp: new Date().toISOString(),
                    alerts
                });
            } catch (error) {
                logger.error('Error getting health system controller alerts:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system controller alerts',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller backup endpoint
        this.app.post('/backup', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const result = await this.healthSystemOrchestrator.backupSystemData(backupPath);
                res.json(result);
            } catch (error) {
                logger.error('Error backing up health system controller data:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to backup health system controller data',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller restore endpoint
        this.app.post('/restore', async (req, res) => {
            const { backupPath } = req.body;
            
            try {
                const result = await this.healthSystemOrchestrator.restoreSystemData(backupPath);
                res.json(result);
            } catch (error) {
                logger.error('Error restoring health system controller data:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restore health system controller data',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system controller documentation endpoint
        this.app.get('/docs', (req, res) => {
            res.json({
                service: 'Health System Controller Documentation',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system/status',
                    start: '/health-system/start',
                    stop: '/health-system/stop',
                    restart: '/health-system/restart',
                    health: '/health-system/health',
                    report: '/health-system/report',
                    alerts: '/health-system/alerts',
                    backup: '/health-system/backup',
                    restore: '/health-system/restore'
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
            logger.error('Health system controller error:', err);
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

    startController() {
        this.app.listen(this.port, () => {
            logger.info(`Health system controller running on port ${this.port}`);
            
            // Log initial health system controller status
            const overview = this.healthSystemOrchestrator.getSystemOverview();
            const status = overview.healthy === overview.totalChecks ? 'healthy' : 'unhealthy';
            logger.info(`Health system controller status: ${status} (${overview.healthy}/${overview.totalChecks} healthy checks)`);
        });
    }

    stopController() {
        return new Promise((resolve) => {
            this.app.close(() => {
                logger.info('Health system controller stopped');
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

module.exports = HealthSystemController;