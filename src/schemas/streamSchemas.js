'use strict';
const Joi = require('joi');

const VALID_CODECS = ['h264', 'h265', 'av1'];
const VALID_RESOLUTIONS = /^\d{3,4}x\d{3,4}$/;

const qualitySchema = Joi.object({
  resolution: Joi.string().pattern(VALID_RESOLUTIONS)
    .messages({ 'string.pattern.base': 'resolution must be WxH format (e.g. 1920x1080)' }),
  bitrate: Joi.number().integer().min(100_000).max(10_000_000)
    .messages({ 'number.min': 'bitrate min 100000', 'number.max': 'bitrate max 10000000' }),
  frameRate: Joi.number().integer().min(1).max(60),
  codec: Joi.string().valid(...VALID_CODECS)
}).min(1).required();

const cameraSchema = Joi.object({
  deviceId: Joi.string().min(1).max(512).required(),
  source: Joi.string().valid('camera', 'screen', 'virtual').required()
});

const streamConfigSchema = Joi.object({
  video: Joi.object({
    primaryStream: Joi.object({
      resolution: Joi.string().pattern(VALID_RESOLUTIONS),
      bitrate: Joi.number().integer().min(100_000).max(10_000_000),
      frameRate: Joi.number().integer().min(1).max(60),
      codec: Joi.string().valid(...VALID_CODECS)
    })
  }),
  audio: Joi.object({
    primaryAudio: Joi.object({
      sampleRate: Joi.number().valid(8000, 16000, 22050, 44100, 48000),
      channels: Joi.number().valid(1, 2),
      bitrate: Joi.number().integer().min(32000).max(320000)
    })
  }),
  streaming: Joi.object({
    serverUrl: Joi.string().uri({ scheme: ['rtmp', 'rtmps', 'http', 'https'] }),
    port: Joi.number().integer().min(1).max(65535),
    streamKey: Joi.string().min(1).max(256)
  }),
  monitoring: Joi.object({
    interval: Joi.number().integer().min(1000).max(60000),
    thresholds: Joi.object({
      cpu: Joi.number().min(0).max(100),
      memory: Joi.number().min(0).max(100),
      disk: Joi.number().min(0).max(100)
    })
  })
});

module.exports = { qualitySchema, cameraSchema, streamConfigSchema };
