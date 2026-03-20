'use strict';
process.env.NODE_ENV = 'test';

const { errorHandler, notFoundHandler } = require('../../../src/middleware/errorHandler');
const { AppError, ValidationError } = require('../../../src/errors');

jest.mock('../../../src/utils/logger', () => ({
  error: jest.fn(),
  warn:  jest.fn(),
  info:  jest.fn(),
  debug: jest.fn(),
  requestLogger: (req, res, next) => next()
}));

function makeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  let req, res, next;
  beforeEach(() => {
    req  = { method: 'GET', originalUrl: '/test', ip: '127.0.0.1' };
    res  = makeRes();
    next = jest.fn();
  });

  it('uses error.statusCode when present', () => {
    const err = new AppError('Test error', 400, 'TEST');
    errorHandler(err, req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('defaults to 500 for unknown errors', () => {
    errorHandler(new Error('boom'), req, res, next);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('returns structured error body', () => {
    errorHandler(new AppError('oops', 422, 'UNPROCESSABLE'), req, res, next);
    const body = res.json.mock.calls[0][0];
    expect(body).toMatchObject({
      success: false,
      error: { code: 'UNPROCESSABLE', message: 'oops' },
      timestamp: expect.any(String),
      path: '/test'
    });
  });

  it('includes validation details for ValidationError', () => {
    const err = new ValidationError('bad input', [{ field: 'x', message: 'required' }]);
    errorHandler(err, req, res, next);
    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toHaveLength(1);
  });

  it('masks real message for non-operational errors in production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    errorHandler(new Error('secret internal detail'), req, res, next);
    const body = res.json.mock.calls[0][0];
    expect(body.error.message).not.toContain('secret internal detail');
    process.env.NODE_ENV = prev;
  });

  it('includes stack in development', () => {
    process.env.NODE_ENV = 'development';
    const err = new AppError('dev error');
    errorHandler(err, req, res, next);
    const body = res.json.mock.calls[0][0];
    expect(body.error).toHaveProperty('stack');
    process.env.NODE_ENV = 'test';
  });
});

describe('notFoundHandler', () => {
  it('returns 404 with NOT_FOUND code', () => {
    const req = { method: 'GET', originalUrl: '/missing' };
    const res = makeRes();
    notFoundHandler(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
    const body = res.json.mock.calls[0][0];
    expect(body).toMatchObject({
      success: false,
      error: { code: 'NOT_FOUND' }
    });
  });
});
