'use strict';

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = []) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403, 'FORBIDDEN');
  }
}

class StreamError extends AppError {
  constructor(message, code = 'STREAM_ERROR') {
    super(message, 500, code);
    this.domain = 'stream';
  }
}

class StreamConflictError extends AppError {
  constructor(message) {
    super(message, 409, 'STREAM_CONFLICT');
    this.domain = 'stream';
  }
}

class ConfigError extends AppError {
  constructor(message, code = 'CONFIG_ERROR') {
    super(message, 500, code);
    this.domain = 'config';
  }
}

class PluginError extends AppError {
  constructor(message, pluginName) {
    super(message, 500, 'PLUGIN_ERROR');
    this.pluginName = pluginName;
    this.domain = 'plugin';
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  StreamError,
  StreamConflictError,
  ConfigError,
  PluginError
};
