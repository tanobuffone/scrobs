#!/usr/bin/env node
'use strict';
/**
 * Minimal health check for Docker HEALTHCHECK and external probes.
 * Exits 0 if server responds 200, exits 1 otherwise.
 * Does NOT start a server — only probes the already-running one.
 */
const http = require('http');
const PORT = process.env.PORT || 3000;

const req = http.get(`http://localhost:${PORT}/health`, { timeout: 5000 }, (res) => {
  process.exit(res.statusCode === 200 ? 0 : 1);
});
req.on('error', () => process.exit(1));
req.on('timeout', () => { req.destroy(); process.exit(1); });
