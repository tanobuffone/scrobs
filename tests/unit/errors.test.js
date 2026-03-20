'use strict';
const {
  AppError, ValidationError, NotFoundError, UnauthorizedError,
  ForbiddenError, StreamError, StreamConflictError, ConfigError, PluginError
} = require('../../src/errors');

describe('Error classes', () => {
  test('AppError has correct defaults', () => {
    const e = new AppError('test');
    expect(e.statusCode).toBe(500);
    expect(e.code).toBe('INTERNAL_ERROR');
    expect(e.isOperational).toBe(true);
    expect(e.message).toBe('test');
  });

  test('ValidationError is 400', () => {
    const e = new ValidationError('bad input', [{ field: 'x', message: 'required' }]);
    expect(e.statusCode).toBe(400);
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.details).toHaveLength(1);
  });

  test('NotFoundError is 404', () => {
    const e = new NotFoundError('Stream');
    expect(e.statusCode).toBe(404);
    expect(e.message).toMatch(/Stream/);
  });

  test('UnauthorizedError is 401', () => {
    expect(new UnauthorizedError().statusCode).toBe(401);
  });

  test('ForbiddenError is 403', () => {
    expect(new ForbiddenError().statusCode).toBe(403);
  });

  test('StreamConflictError is 409', () => {
    const e = new StreamConflictError('already running');
    expect(e.statusCode).toBe(409);
    expect(e.domain).toBe('stream');
  });

  test('PluginError stores pluginName', () => {
    const e = new PluginError('load failed', 'my-plugin');
    expect(e.pluginName).toBe('my-plugin');
    expect(e.domain).toBe('plugin');
  });

  test('instanceof checks work', () => {
    expect(new ValidationError('x')).toBeInstanceOf(AppError);
    expect(new StreamError('x')).toBeInstanceOf(AppError);
  });
});
