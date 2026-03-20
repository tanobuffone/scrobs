/**
 * Jest Test Setup
 * Global test configuration and utilities
 */

// Set test environment
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.JWT_SECRET = 'test-jwt-secret-long-enough-for-validation-32chars';
process.env.REDIS_ENABLED = 'false';
process.env.LOG_LEVEL = 'error';

// Mock console methods during tests
global.console = {
  ...console,
  // Uncomment to ignore specific console methods during tests
  // log: jest.fn(),
  // debug: jest.fn(),
  // info: jest.fn(),
  // warn: jest.fn(),
  // error: jest.fn(),
};

// Global test utilities
global.testUtils = {
  /**
   * Create a mock request object
   */
  mockRequest: (options = {}) => ({
    body: {},
    params: {},
    query: {},
    headers: {},
    ...options
  }),

  /**
   * Create a mock response object
   */
  mockResponse: () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    res.end = jest.fn().mockReturnValue(res);
    return res;
  },

  /**
   * Create a mock next function
   */
  mockNext: () => jest.fn()
};

// Cleanup after all tests
afterAll(async () => {
  // Add any global cleanup here
});
