'use strict';
const logger = require('../utils/logger');
const { AppError } = require('../errors');

const errorHandler = (err, req, res, next) => {
  // Determine if this is a known operational error
  const isOperational = err instanceof AppError;

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  // Log with appropriate level
  if (statusCode >= 500) {
    logger.error('Unhandled error', {
      code,
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip
    });
  } else {
    logger.warn('Client error', {
      code,
      message: err.message,
      url: req.originalUrl,
      method: req.method
    });
  }

  const body = {
    success: false,
    error: {
      code,
      message: isOperational ? err.message : 'An unexpected error occurred'
    },
    timestamp: new Date().toISOString(),
    path: req.originalUrl
  };

  // Include validation details
  if (err.details) body.error.details = err.details;

  // Include stack in development
  if (process.env.NODE_ENV === 'development') {
    body.error.stack = err.stack;
  }

  res.status(statusCode).json(body);
};

const notFoundHandler = (req, res) => {
  logger.warn('Route not found', { method: req.method, url: req.originalUrl });
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`
    },
    timestamp: new Date().toISOString()
  });
};

module.exports = { errorHandler, notFoundHandler };
