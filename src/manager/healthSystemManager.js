const HealthSystemController = require('../controller/healthSystemController');
const logger = require('../utils/logger');

class HealthSystemManager {
    constructor() {
        this.healthSystemController = new HealthSystemController();
        this.app = express();
        this.port = process.env.HEALTH_SYSTEM_MANAGER_PORT || 3004;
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
        
        // Health system manager middleware
        this.app.use('/health-system-manager', (req, res, next) => {
            res.json({
                service: 'Health System Manager',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-manager/status',
                    start: '/health-system-manager/start',
                    stop: '/health-system-manager/stop',
                    restart: '/health-system-manager/restart',
                    health: '/health-system-manager/health',
                    report: '/health-system-manager/report',
                    alerts: '/health-system-manager/alerts'
                }
            });
        });
    }

    setupRoutes() {
        // Health system manager endpoints
        this.app.get('/', (req, res) => {
            res.json({
                service: 'Health System Manager',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-manager/status',
                    start: '/health-system-manager/start',
                    stop: '/health-system-manager/stop',
                    restart: '/health-system-manager/restart',
                    health: '/health-system-manager/health',
                    report: '/health-system-manager/report',
                    alerts: '/health-system-manager/alerts'
                }
            });
        });

        // Health system manager status endpoint
        this.app.get('/status', (req, res) => {
            res.json({
                timestamp: new Date().toISOString(),
                running: true,
                controllerPort: this.healthSystemController.getPort(),
                healthChecks: [
                    'system',
                    'database',
                    'filesystem',
                    'network',
                    'services',
                    'custom'
                ],
                systemHealthy: true
            });
        });

        // Health system manager start endpoint
        this.app.post('/start', async (req, res) => {
            try {
                // Start the health system controller
                await this.healthSystemController.startController();
                res.json({
                    status: 'success',
                    message: 'Health system manager started successfully',
                    timestamp: new Date().toISOString(),
                    controllerPort: this.healthSystemController.getPort()
                });
            } catch (error) {
                logger.error('Error starting health system manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to start health system manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager stop endpoint
        this.app.post('/stop', async (req, res) => {
            try {
                // Stop the health system controller
                await this.healthSystemController.stopController();
                res.json({
                    status: 'success',
                    message: 'Health system manager stopped successfully',
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                logger.error('Error stopping health system manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to stop health system manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager restart endpoint
        this.app.post('/restart', async (req, res) => {
            try {
                // Restart the health system controller
                await this.healthSystemController.stopController();
                await this.healthSystemController.startController();
                res.json({
                    status: 'success',
                    message: 'Health system manager restarted successfully',
                    timestamp: new Date().toISOString(),
                    controllerPort: this.healthSystemController.getPort()
                });
            } catch (error) {
                logger.error('Error restarting health system manager:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restart health system manager',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager health endpoint
        this.app.get('/health', async (req, res) => {
            try {
                // This would need to be implemented based on actual health checks
                res.json({
                    timestamp: new Date().toISOString(),
                    status: 'healthy',
                    checks: [
                        { name: 'controller', status: 'healthy' },
                        { name: 'system', status: 'healthy' }
                    ]
                });
            } catch (error) {
                logger.error('Error getting health system manager health:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system manager health',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager report endpoint
        this.app.get('/report', async (req, res) => {
            try {
                // This would need to be implemented based on actual reporting
                res.json({
                    timestamp: new Date().toISOString(),
                    report: {
                        status: 'healthy',
                        checks: [
                            { name: 'controller', status: 'healthy' },
                            { name: 'system', status: 'healthy' }
                        ],
                        timestamp: new Date().toISOString()
                    }
                });
            } catch (error) {
                logger.error('Error generating health system manager report:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to generate health system manager report',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager alerts endpoint
        this.app.get('/alerts', async (req, res) => {
            try {
                // This would need to be implemented based on actual alerts
                res.json({
                    timestamp: new Date().toISOString(),
                    alerts: []
                });
            } catch (error) {
                logger.error('Error getting health system manager alerts:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system manager alerts',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system manager documentation endpoint
        this.app.get('/docs', (req, res) => {
            res.json({
                service: 'Health System Manager Documentation',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-manager/status',
                    start: '/health-system-manager/start',
                    stop: '/health-system-manager/stop',
                    restart: '/health-system-manager/restart',
                    health: '/health-system-manager/health',
                    report: '/health-system-manager/report',
                    alerts: '/health-system-manager/alerts'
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
            logger.error('Health system manager error:', err);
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
            logger.info(`Health system manager running on port ${this.port}`);
            
            // Log initial health system manager status
            logger.info('Health system manager started successfully');
        });
    }

    stopManager() {
        return new Promise((resolve) => {
            this.app.close(() => {
                logger.info('Health system manager stopped');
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

module.exports = HealthSystemManager;