const streamService = require('../services/streamService');
const logger = require('../utils/logger');

class StreamController {
    static async getStreamStatus(req, res) {
        try {
            const status = streamService.getStreamStatus();
            res.status(200).json({
                success: true,
                data: status,
                message: 'Stream status retrieved successfully'
            });
        } catch (error) {
            logger.error('Error getting stream status:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve stream status'
            });
        }
    }

    static async startStream(req, res) {
        try {
            const result = await streamService.startStream();
            res.status(200).json({
                success: result.success,
                message: result.message
            });
        } catch (error) {
            logger.error('Error starting stream:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to start stream'
            });
        }
    }

    static async stopStream(req, res) {
        try {
            const result = await streamService.stopStream();
            res.status(200).json({
                success: result.success,
                message: result.message
            });
        } catch (error) {
            logger.error('Error stopping stream:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to stop stream'
            });
        }
    }

    static async restartStream(req, res) {
        try {
            const result = await streamService.restartStream();
            res.status(200).json({
                success: result.success,
                message: result.message
            });
        } catch (error) {
            logger.error('Error restarting stream:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to restart stream'
            });
        }
    }

    static async updateQualitySettings(req, res) {
        try {
            const { resolution, bitrate, frameRate } = req.body;
            
            if (!resolution || !bitrate || !frameRate) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required quality settings: resolution, bitrate, frameRate'
                });
            }

            const qualitySettings = {
                resolution,
                bitrate: parseInt(bitrate),
                frameRate: parseInt(frameRate)
            };

            const success = await streamService.updateQualitySettings(qualitySettings);
            
            if (success.success) {
                res.status(200).json({
                    success: true,
                    message: 'Stream quality settings updated successfully'
                });
            } else {
                res.status(500).json({
                    success: false,
                    message: success.message || 'Failed to update stream quality settings'
                });
            }
        } catch (error) {
            logger.error('Error updating stream quality settings:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update stream quality settings'
            });
        }
    }

    static async updateCameraSettings(req, res) {
        try {
            const { deviceId, source } = req.body;
            
            if (!deviceId || !source) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required camera settings: deviceId, source'
                });
            }

            const cameraSettings = {
                deviceId,
                source
            };

            const success = await streamService.updateCameraSettings(cameraSettings);
            
            if (success.success) {
                res.status(200).json({
                    success: true,
                    message: 'Stream camera settings updated successfully'
                });
            } else {
                res.status(500).json({
                    success: false,
                    message: success.message || 'Failed to update stream camera settings'
                });
            }
        } catch (error) {
            logger.error('Error updating stream camera settings:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update stream camera settings'
            });
        }
    }

    static async getAvailableCameras(req, res) {
        try {
            const cameras = await streamService.getAvailableCameras();
            res.status(200).json({
                success: true,
                data: cameras,
                message: 'Available cameras retrieved successfully'
            });
        } catch (error) {
            logger.error('Error getting available cameras:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve available cameras'
            });
        }
    }

    static async getAvailableScreens(req, res) {
        try {
            const screens = await streamService.getAvailableScreens();
            res.status(200).json({
                success: true,
                data: screens,
                message: 'Available screens retrieved successfully'
            });
        } catch (error) {
            logger.error('Error getting available screens:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve available screens'
            });
        }
    }

    static async getStreamMetrics(req, res) {
        try {
            const metrics = await streamService.getSystemMetrics();
            res.status(200).json({
                success: true,
                data: metrics,
                message: 'Stream metrics retrieved successfully'
            });
        } catch (error) {
            logger.error('Error getting stream metrics:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve stream metrics'
            });
        }
    }

    static async updateStreamConfig(req, res) {
        try {
            const newConfig = req.body;
            
            if (!newConfig) {
                return res.status(400).json({
                    success: false,
                    message: 'No configuration data provided'
                });
            }

            const success = await streamService.updateStreamConfig(newConfig);
            
            if (success) {
                res.status(200).json({
                    success: true,
                    message: 'Stream configuration updated successfully'
                });
            } else {
                res.status(500).json({
                    success: false,
                    message: 'Failed to update stream configuration'
                });
            }
        } catch (error) {
            logger.error('Error updating stream configuration:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update stream configuration'
            });
        }
    }

    static async getStreamConfig(req, res) {
        try {
            const config = await streamService.getStreamConfig();
            
            res.status(200).json({
                success: true,
                data: config,
                message: 'Stream configuration retrieved successfully'
            });
        } catch (error) {
            logger.error('Error getting stream configuration:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to retrieve stream configuration'
            });
        }
    }
}

// Export individual methods for route handlers
module.exports = {
    getStreamStatus: StreamController.getStreamStatus.bind(StreamController),
    startStream: StreamController.startStream.bind(StreamController),
    stopStream: StreamController.stopStream.bind(StreamController),
    restartStream: StreamController.restartStream.bind(StreamController),
    updateQualitySettings: StreamController.updateQualitySettings.bind(StreamController),
    updateCameraSettings: StreamController.updateCameraSettings.bind(StreamController),
    updateStreamConfig: StreamController.updateStreamConfig.bind(StreamController),
    getStreamConfig: StreamController.getStreamConfig.bind(StreamController),
    getAvailableCameras: StreamController.getAvailableCameras.bind(StreamController),
    getAvailableScreens: StreamController.getAvailableScreens.bind(StreamController),
    getStreamMetrics: StreamController.getStreamMetrics.bind(StreamController)
};
