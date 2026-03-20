const express = require('express');
const router = express.Router();
const analyticsService = require('../services/analyticsService');
const logger = require('../utils/logger');

router.get('/metrics', (req, res) => {
    try {
        const metrics = analyticsService.getAnalytics();
        res.json({
            success: true,
            data: metrics,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        logger.error('Failed to fetch metrics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch metrics'
        });
    }
});

router.get('/report', (req, res) => {
    try {
        const report = analyticsService.generateReport();
        res.json({
            success: true,
            data: report,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        logger.error('Failed to generate report:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate report'
        });
    }
});

router.get('/dashboard', (req, res) => {
    try {
        const metrics = analyticsService.getAnalytics();
        
        res.render('analytics/dashboard', {
            title: 'Analytics Dashboard',
            metrics: metrics,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        logger.error('Failed to render dashboard:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to render dashboard'
        });
    }
});

router.post('/clear', (req, res) => {
    try {
        analyticsService.resetData();
        res.json({
            success: true,
            message: 'Analytics data cleared successfully'
        });
    } catch (error) {
        logger.error('Failed to clear analytics data:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to clear analytics data'
        });
    }
});

module.exports = router;