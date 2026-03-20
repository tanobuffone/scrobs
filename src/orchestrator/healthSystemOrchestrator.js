const HealthSystemManager = require('../manager/healthSystemManager');
const logger = require('../utils/logger');

class HealthSystemOrchestrator {
    constructor() {
        this.healthSystemManager = new HealthSystemManager();
        this.app = express();
        this.port = process.env.HEALTH_SYSTEM_ORCHESTRATOR_PORT || 3005;
        this.initializeOrchestrator();
    }

    initializeOrchestrator() {
        this.setupMiddleware();
        this.setupRoutes();
        this.setupErrorHandling();
        this.startOrchestrator();
    }

    setupMiddleware() {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Health system orchestrator middleware
        this.app.use('/health-system-orchestrator', (req, res, next) => {
            res.json({
                service: 'Health System Orchestrator',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-orchestrator/status',
                    start: '/health-system-orchestrator/start',
                    stop: '/health-system-orchestrator/stop',
                    restart: '/health-system-orchestrator/restart',
                    health: '/health-system-orchestrator/health',
                    report: '/health-system-orchestrator/report',
                    alerts: '/health-system-orchestrator/alerts'
                }
            });
        });
    }

    setupRoutes() {
        // Health system orchestrator endpoints
        this.app.get('/', (req, res) => {
            res.json({
                service: 'Health System Orchestrator',
                version: '1.0.0',
                status: 'running',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-orchestrator/status',
                    start: '/health-system-orchestrator/start',
                    stop: '/health-system-orchestrator/stop',
                    restart: '/health-system-orchestrator/restart',
                    health: '/health-system-orchestrator/health',
                    report: '/health-system-orchestrator/report',
                    alerts: '/health-system-orchestrator/alerts'
                }
            });
        });

        // Health system orchestrator status endpoint
        this.app.get('/status', (req, res) => {
            res.json({
                timestamp: new Date().toISOString(),
                running: true,
                managerPort: this.healthSystemManager.getPort(),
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

        // Health system orchestrator start endpoint
        this.app.post('/start', async (req, res) => {
            try {
                // Start the health system manager
                await this.healthSystemManager.start();
                res.json({
                    status: 'success',
                    message: 'Health system orchestrator started successfully',
                    timestamp: new Date().toISOString(),
                    managerPort: this.healthSystemManager.getPort()
                });
            } catch (error) {
                logger.error('Error starting health system orchestrator:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to start health system orchestrator',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator stop endpoint
        this.app.post('/stop', async (req, res) => {
            try {
                // Stop the health system manager
                await this.healthSystemManager.stop();
                res.json({
                    status: 'success',
                    message: 'Health system orchestrator stopped successfully',
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                logger.error('Error stopping health system orchestrator:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to stop health system orchestrator',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator restart endpoint
        this.app.post('/restart', async (req, res) => {
            try {
                // Restart the health system manager
                await this.healthSystemManager.stop();
                await this.healthSystemManager.start();
                res.json({
                    status: 'success',
                    message: 'Health system orchestrator restarted successfully',
                    timestamp: new Date().toISOString(),
                    managerPort: this.healthSystemManager.getPort()
                });
            } catch (error) {
                logger.error('Error restarting health system orchestrator:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to restart health system orchestrator',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator health endpoint
        this.app.get('/health', async (req, res) => {
            try {
                // This would need to be implemented based on actual health checks
                res.json({
                    timestamp: new Date().toISOString(),
                    status: 'healthy',
                    checks: [
                        { name: 'manager', status: 'healthy' },
                        { name: 'system', status: 'healthy' }
                    ]
                });
            } catch (error) {
                logger.error('Error getting health system orchestrator health:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system orchestrator health',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator report endpoint
        this.app.get('/report', async (req, res) => {
            try {
                // This would need to be implemented based on actual reporting
                res.json({
                    timestamp: new Date().toISOString(),
                    report: {
                        status: 'healthy',
                        checks: [
                            { name: 'manager', status: 'healthy' },
                            { name: 'system', status: 'healthy' }
                        ],
                        timestamp: new Date().toISOString()
                    }
                });
            } catch (error) {
                logger.error('Error generating health system orchestrator report:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to generate health system orchestrator report',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator alerts endpoint
        this.app.get('/alerts', async (req, res) => {
            try {
                // This would need to be implemented based on actual alerts
                res.json({
                    timestamp: new Date().toISOString(),
                    alerts: []
                });
            } catch (error) {
                logger.error('Error getting health system orchestrator alerts:', error);
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to retrieve health system orchestrator alerts',
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Health system orchestrator documentation endpoint
        this.app.get('/docs', (req, res) => {
            res.json({
                service: 'Health System Orchestrator Documentation',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                endpoints: {
                    status: '/health-system-orchestrator/status',
                    start: '/health-system-orchestrator/start',
                    stop: '/health-system-orchestrator/stop',
                    restart: '/health-system-orchestrator/restart',
                    health: '/health-system-orchestrator/health',
                    report: '/health-system-orchestrator/report',
                    alerts: '/health-system-orchestrator/alerts'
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
            logger.error('Health system orchestrator error:', err);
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

    startOrchestrator() {
        this.app.listen(this.port, () => {
            logger.info(`Health system orchestrator running on port ${this.port}`);
            
            // Log initial health system orchestrator status
            logger.info('Health system orchestrator started successfully');
        });
    }

    stopOrchestrator() {
        return new Promise((resolve) => {
            this.app.close(() => {
                logger.info('Health system orchestrator stopped');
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

module.exports = HealthSystemOrchestrator;