const { EventEmitter } = require('events');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class AnalyticsService extends EventEmitter {
    constructor() {
        super();
        this.init();
    }

    init() {
        this.data = {
            usage: {
                requests: 0,
                users: 0,
                sessions: 0,
                errors: 0,
                apiCalls: 0,
                lastRequest: null
            },
            performance: {
                responseTimes: [],
                avgResponseTime: 0,
                maxResponseTime: 0,
                minResponseTime: 0,
                memoryUsage: [],
                cpuUsage: []
            },
            system: {
                uptime: process.uptime(),
                platform: process.platform,
                nodeVersion: process.version,
                startTime: new Date()
            }
        };

        this.config = {
            dataRetentionDays: 30,
            alertThresholds: {
                highErrorRate: 0.1,
                slowResponseTime: 2000,
                highMemoryUsage: 80
            },
            reportingInterval: 60000 // 1 minute
        };

        this.loadHistoricalData();
        this.setupReporting();
        this.setupEventListeners();

        logger.info('Analytics service initialized');
    }

    loadHistoricalData() {
        const dataPath = path.join(__dirname, '../../data/analytics.json');
        
        if (fs.existsSync(dataPath)) {
            try {
                const historicalData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
                this.data = { ...this.data, ...historicalData };
                logger.info('Historical analytics data loaded');
            } catch (error) {
                logger.error('Failed to load historical analytics data:', error);
            }
        }
    }

    saveData() {
        const dataPath = path.join(__dirname, '../../data/analytics.json');
        
        try {
            const dataDir = path.dirname(dataPath);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            
            fs.writeFileSync(dataPath, JSON.stringify(this.data, null, 2));
        } catch (error) {
            logger.error('Failed to save analytics data:', error);
        }
    }

    setupEventListeners() {
        this.on('request', (requestData) => {
            this.trackRequest(requestData);
        });

        this.on('error', (errorData) => {
            this.trackError(errorData);
        });

        this.on('performance', (performanceData) => {
            this.trackPerformance(performanceData);
        });

        this.on('userAction', (userData) => {
            this.trackUserAction(userData);
        });
    }

    setupReporting() {
        setInterval(() => {
            this.generateReport();
            this.saveData();
        }, this.config.reportingInterval);
    }

    trackRequest(requestData) {
        this.data.usage.requests++;
        this.data.usage.lastRequest = new Date();
        
        if (requestData.userId) {
            this.data.usage.users = new Set([
                ...(this.data.usage.users || []),
                requestData.userId
            ]).size;
        }

        if (requestData.responseTime) {
            this.data.performance.responseTimes.push(requestData.responseTime);
            this.updatePerformanceMetrics();
        }

        this.checkAlertConditions();
    }

    trackError(errorData) {
        this.data.usage.errors++;
        
        if (errorData.responseTime) {
            this.data.performance.responseTimes.push(errorData.responseTime);
            this.updatePerformanceMetrics();
        }

        this.checkAlertConditions();
    }

    trackPerformance(performanceData) {
        if (performanceData.memoryUsage) {
            this.data.performance.memoryUsage.push(performanceData.memoryUsage);
        }

        if (performanceData.cpuUsage) {
            this.data.performance.cpuUsage.push(performanceData.cpuUsage);
        }

        this.updatePerformanceMetrics();
        this.checkAlertConditions();
    }

    trackUserAction(userData) {
        this.data.usage.sessions++;
        
        if (userData.userId) {
            this.data.usage.users = new Set([
                ...(this.data.usage.users || []),
                userData.userId
            ]).size;
        }

        this.checkAlertConditions();
    }

    updatePerformanceMetrics() {
        const responseTimes = this.data.performance.responseTimes;
        
        if (responseTimes.length > 0) {
            this.data.performance.avgResponseTime = 
                responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
            this.data.performance.maxResponseTime = Math.max(...responseTimes);
            this.data.performance.minResponseTime = Math.min(...responseTimes);
        }
    }

    checkAlertConditions() {
        const { usage, performance } = this.data;
        const { alertThresholds } = this.config;

        if (usage.errors / usage.requests > alertThresholds.highErrorRate) {
            this.emit('alert', {
                type: 'highErrorRate',
                message: `High error rate detected: ${usage.errors}/${usage.requests}`,
                severity: 'warning'
            });
        }

        if (performance.avgResponseTime > alertThresholds.slowResponseTime) {
            this.emit('alert', {
                type: 'slowResponseTime',
                message: `Slow response time detected: ${performance.avgResponseTime}ms`,
                severity: 'warning'
            });
        }

        if (performance.memoryUsage.length > 0) {
            const recentMemoryUsage = performance.memoryUsage.slice(-10);
            const avgMemoryUsage = recentMemoryUsage.reduce((sum, usage) => sum + usage, 0) / recentMemoryUsage.length;
            
            if (avgMemoryUsage > alertThresholds.highMemoryUsage) {
                this.emit('alert', {
                    type: 'highMemoryUsage',
                    message: `High memory usage detected: ${avgMemoryUsage}%`,
                    severity: 'warning'
                });
            }
        }
    }

    generateReport() {
        const report = {
            timestamp: new Date(),
            usage: { ...this.data.usage },
            performance: { ...this.data.performance },
            system: { ...this.data.system }
        };

        this.emit('report', report);
        logger.info('Analytics report generated', report);
        
        return report;
    }

    getAnalytics() {
        return {
            ...this.data,
            timestamp: new Date()
        };
    }

    resetData() {
        this.init();
        logger.info('Analytics data reset');
    }
}

module.exports = new AnalyticsService();