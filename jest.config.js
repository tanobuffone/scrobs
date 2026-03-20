/**
 * Jest Configuration for SCROBS
 * Testing framework configuration
 */
module.exports = {
  // Test environment
  testEnvironment: 'node',
  
  // Test file patterns
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js',
    '**/__tests__/**/*.test.js'
  ],
  
  // Coverage configuration
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: [
    'text',
    'lcov',
    'html'
  ],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/plugins/**',
    '!src/server.js',
    '!**/node_modules/**'
  ],
  
  // Coverage thresholds
  coverageThreshold: {
    global: {
      branches: 60,
      functions: 65,
      lines: 65,
      statements: 65
    }
  },
  
  // Setup files
  setupFilesAfterEnv: ['./tests/setup.js'],
  
  // Module paths
  moduleDirectories: [
    'node_modules',
    'src'
  ],
  
  // Verbose output
  verbose: true,
  
  // Clear mocks between tests
  clearMocks: true,
  
  // Test timeout (10 seconds)
  testTimeout: 10000
};
