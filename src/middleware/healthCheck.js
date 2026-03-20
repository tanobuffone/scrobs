const { performance } = require('perf_hooks');
const fs = require('fs').promises;
const path = require('path');

class HealthCheck {
    constructor() {
        this.healthChecks = new Map();
        this.monitoringData = new Map();
        this.alerts = new Map();
        this.scheduledChecks = new Map();
    }

    // Register a health check
    registerHealthCheck(name, checkFunction, interval = 60000) {
        this.healthChecks.set(name, {
            checkFunction,
            interval,
            lastCheck: null,
            status: 'pending',
            lastDuration: 0,
            lastResult: null
        });
    }

    // Execute a specific health check
    async executeHealthCheck(name) {
        const check = this.healthChecks.get(name);
        if (!check) {
            throw new Error(`Health check ${name} not found`);
        }

        const startTime = performance.now();
        let result;
        let error = null;

        try {
            result = await check.checkFunction();
            check.status = 'healthy';
        } catch (err) {
            error = err;
            check.status = 'unhealthy';
        }

        const duration = performance.now() - startTime;
        check.lastCheck = new Date();
        check.lastDuration = duration;
        check.lastResult = { result, error, duration };

        // Update monitoring data
        this.updateMonitoringData(name, check.status, duration, error);

        // Trigger alerts if needed
        this.checkForAlerts(name, check.status, error);

        return { name, status: check.status, duration, result, error };
    }

    // Execute all health checks
    async executeAllHealthChecks() {
        const results = [];
        const checkNames = Array.from(this.healthChecks.keys());

        for (const name of checkNames) {
            try {
                const result = await this.executeHealthCheck(name);
                results.push(result);
            } catch (error) {
                results.push({
                    name,
                    status: 'error',
                    error: error.message
                });
            }
        }

        return results;
    }

    // Schedule periodic health checks
    scheduleHealthCheck(name, interval = null) {
        const check = this.healthChecks.get(name);
        if (!check) {
            throw new Error(`Health check ${name} not found`);
        }

        const checkInterval = interval || check.interval;
        
        if (this.scheduledChecks.has(name)) {
            clearInterval(this.scheduledChecks.get(name));
        }

        const intervalId = setInterval(async () => {
            try {
                await this.executeHealthCheck(name);
            } catch (error) {
                console.error(`Error executing scheduled health check ${name}:`, error);
            }
        }, checkInterval);

        this.scheduledChecks.set(name, intervalId);
        return intervalId;
    }

    // Schedule all health checks
    scheduleAllHealthChecks() {
        const checkNames = Array.from(this.healthChecks.keys());
        
        for (const name of checkNames) {
            this.scheduleHealthCheck(name);
        }
    }

    // Update monitoring data
    updateMonitoringData(name, status, duration, error) {
        const timestamp = Date.now();
        
        if (!this.monitoringData.has(name)) {
            this.monitoringData.set(name, {
                history: [],
                statusCounts: { healthy: 0, unhealthy: 0, error: 0 },
                totalDuration: 0,
                checkCount: 0
            });
        }

        const data = this.monitoringData.get(name);
        data.history.push({
            timestamp,
            status,
            duration,
            error: error ? error.message : null
        });

        // Keep only last 100 entries for memory efficiency
        if (data.history.length > 100) {
            data.history.shift();
        }

        data.statusCounts[status]++;
        data.totalDuration += duration;
        data.checkCount++;
    }

    // Check for alerts
    checkForAlerts(name, status, error) {
        if (status === 'unhealthy' || status === 'error') {
            const alertId = `${name}-${Date.now()}`;
            
            this.alerts.set(alertId, {
                name,
                status,
                error: error ? error.message : 'Unknown error',
                timestamp: new Date(),
                acknowledged: false
            });

            console.warn(`ALERT: Health check ${name} failed:`, error ? error.message : 'Unknown error');
        }
    }

    // Get health check status
    getHealthCheckStatus(name) {
        const check = this.healthChecks.get(name);
        if (!check) {
            return null;
        }

        return {
            name,
            status: check.status,
            lastCheck: check.lastCheck,
            lastDuration: check.lastDuration,
            lastResult: check.lastResult
        };
    }

    // Get all health check statuses
    getAllHealthCheckStatuses() {
        const statuses = [];
        
        for (const [name, check] of this.healthChecks) {
            statuses.push({
                name,
                status: check.status,
                lastCheck: check.lastCheck,
                lastDuration: check.lastDuration,
                lastResult: check.lastResult
            });
        }

        return statuses;
    }

    // Get monitoring data
    getMonitoringData(name) {
        return this.monitoringData.get(name) || null;
    }

    // Get all monitoring data
    getAllMonitoringData() {
        const data = {};
        
        for (const [name, monitoring] of this.monitoringData) {
            data[name] = monitoring;
        }

        return data;
    }

    // Get alerts
    getAlerts(acknowledged = null) {
        const alerts = [];
        
        for (const [id, alert] of this.alerts) {
            if (acknowledged === null || alert.acknowledged === acknowledged) {
                alerts.push({
                    id,
                    ...alert
                });
            }
        }

        return alerts;
    }

    // Acknowledge an alert
    acknowledgeAlert(alertId) {
        if (this.alerts.has(alertId)) {
            this.alerts.get(alertId).acknowledged = true;
            return true;
        }
        return false;
    }

    // Get system overview
    getSystemOverview() {
        const statuses = this.getAllHealthCheckStatuses();
        const overview = {
            totalChecks: statuses.length,
            healthy: 0,
            unhealthy: 0,
            error: 0,
            averageResponseTime: 0,
            checks: statuses
        };

        let totalDuration = 0;
        let checkCount = 0;

        for (const status of statuses) {
            switch (status.status) {
                case 'healthy':
                    overview.healthy++;
                    break;
                case 'unhealthy':
                    overview.unhealthy++;
                    break;
                case 'error':
                    overview.error++;
                    break;
            }

            if (status.lastDuration) {
                totalDuration += status.lastDuration;
                checkCount++;
            }
        }

        overview.averageResponseTime = checkCount > 0 ? totalDuration / checkCount : 0;
        return overview;
    }

    // Export health data
    exportHealthData() {
        return {
            timestamp: new Date(),
            overview: this.getSystemOverview(),
            healthChecks: this.getAllHealthCheckStatuses(),
            monitoringData: this.getAllMonitoringData(),
            alerts: this.getAlerts()
        };
    }

    // Save health data to file
    async saveHealthData(filePath) {
        const data = this.exportHealthData();
        
        try {
            await fs.writeFile(filePath, JSON.stringify(data, null, 2));
            return true;
        } catch (error) {
            console.error('Error saving health data:', error);
            return false;
        }
    }

    // Load health data from file
    async loadHealthData(filePath) {
        try {
            const data = await fs.readFile(filePath, 'utf8');
            const parsedData = JSON.parse(data);
            
            // Restore monitoring data
            if (parsedData.monitoringData) {
                for (const [name, monitoring] of Object.entries(parsedData.monitoringData)) {
                    this.monitoringData.set(name, monitoring);
                }
            }
            
            // Restore health check statuses
            if (parsedData.healthChecks) {
                for (const check of parsedData.healthChecks) {
                    if (this.healthChecks.has(check.name)) {
                        const existingCheck = this.healthChecks.get(check.name);
                        existingCheck.status = check.status;
                        existingCheck.lastCheck = check.lastCheck;
                        existingCheck.lastDuration = check.lastDuration;
                        existingCheck.lastResult = check.lastResult;
                    }
                }
            }
            
            return true;
        } catch (error) {
            console.error('Error loading health data:', error);
            return false;
        }
    }
}

module.exports = HealthCheck;