#!/usr/bin/env node
'use strict';
/**
 * SCROBS cross-platform CLI
 * Works on Windows, Linux and macOS without extra dependencies.
 *
 * Usage:  node scripts/scrobs.js <command>
 * or:     npm run scrobs <command>
 *
 * Commands:
 *   setup           Create .env, generate secrets, check prerequisites
 *   start           Start server (production)
 *   dev             Start server with auto-reload (nodemon)
 *   test            Run test suite
 *   health          HTTP check against running server
 *   status          Show whether server is reachable
 *   docker:dev      Start Docker stack (dev profile)
 *   docker:prod     Start Docker stack (prod profile)
 *   docker:down     Stop Docker stack
 *   docker:logs     Tail Docker logs
 *   help            Show this help
 */

const { execSync, spawnSync, spawn } = require('child_process');
const fs   = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const os   = require('os');

// ── Constants ─────────────────────────────────────────────────────────────────
const ROOT      = path.resolve(__dirname, '..');
const ENV_FILE  = path.join(ROOT, '.env');
const ENV_EXAMPLE = path.join(ROOT, '.env.example');
const PKG       = require(path.join(ROOT, 'package.json'));
const IS_WIN    = process.platform === 'win32';
const PORT      = parseInt(process.env.PORT || '3000', 10);
const BASE_URL  = `http://localhost:${PORT}`;

// ── Colour helpers (safe — disable if NO_COLOR or not a TTY) ──────────────────
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = {
  reset:  useColor ? '\x1b[0m'  : '',
  bold:   useColor ? '\x1b[1m'  : '',
  dim:    useColor ? '\x1b[2m'  : '',
  green:  useColor ? '\x1b[32m' : '',
  yellow: useColor ? '\x1b[33m' : '',
  red:    useColor ? '\x1b[31m' : '',
  cyan:   useColor ? '\x1b[36m' : '',
  gray:   useColor ? '\x1b[90m' : ''
};

const ok   = (msg) => console.log(`${c.green}[ok]${c.reset}  ${msg}`);
const warn = (msg) => console.log(`${c.yellow}[warn]${c.reset} ${msg}`);
const err  = (msg) => console.log(`${c.red}[err]${c.reset}  ${msg}`);
const info = (msg) => console.log(`${c.cyan}[--]${c.reset}  ${msg}`);
const hr   = ()    => console.log(`${c.gray}${'─'.repeat(50)}${c.reset}`);

// ── Utilities ─────────────────────────────────────────────────────────────────
function which(cmd) {
  try {
    const result = IS_WIN
      ? execSync(`where ${cmd} 2>nul`, { encoding: 'utf8' })
      : execSync(`which ${cmd} 2>/dev/null`, { encoding: 'utf8' });
    return result.trim().split('\n')[0];
  } catch {
    return null;
  }
}

function nodeVersion() {
  const [major] = process.version.replace('v', '').split('.').map(Number);
  return major;
}

function generateSecret(bytes = 48) {
  return crypto.randomBytes(bytes).toString('base64');
}

function httpGet(url, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(body) }); }
        catch { resolve({ status: res.statusCode, body }); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function run(cmd, args = [], opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: IS_WIN,
    ...opts
  });
  if (result.error) throw result.error;
  return result.status || 0;
}

function npmBin(name) {
  const local = path.join(ROOT, 'node_modules', '.bin', name + (IS_WIN ? '.cmd' : ''));
  return fs.existsSync(local) ? local : name;
}

// ── Commands ──────────────────────────────────────────────────────────────────

async function cmdSetup() {
  console.log(`\n${c.bold}SCROBS Setup${c.reset} v${PKG.version}\n`);
  hr();

  // Node version check
  const major = nodeVersion();
  if (major < 18) {
    err(`Node.js 18+ required. Found: ${process.version}`);
    process.exit(1);
  }
  ok(`Node.js ${process.version}`);

  // npm / node_modules
  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    info('Installing dependencies...');
    run('npm', ['install']);
  }
  ok('node_modules present');

  // .env
  if (fs.existsSync(ENV_FILE)) {
    ok('.env already exists — skipping generation');
  } else if (fs.existsSync(ENV_EXAMPLE)) {
    let content = fs.readFileSync(ENV_EXAMPLE, 'utf8');
    // Replace placeholder secrets with real generated values
    content = content.replace(
      /JWT_SECRET=.*/,
      `JWT_SECRET=${generateSecret()}`
    );
    content = content.replace(
      /ENCRYPTION_KEY=.*/,
      `ENCRYPTION_KEY=${generateSecret(32)}`
    );
    content = content.replace(/NODE_ENV=production/, 'NODE_ENV=development');
    content = content.replace(/REDIS_ENABLED=.*/, 'REDIS_ENABLED=false');
    fs.writeFileSync(ENV_FILE, content, 'utf8');
    ok('.env created from .env.example with generated secrets');
  } else {
    // Write minimal .env
    const minimal = [
      'NODE_ENV=development',
      'PORT=3000',
      'HOST=0.0.0.0',
      `JWT_SECRET=${generateSecret()}`,
      `ENCRYPTION_KEY=${generateSecret(32)}`,
      'REDIS_ENABLED=false',
      'LOG_LEVEL=info',
      'CORS_ORIGIN=*',
      'RATE_LIMIT_MAX=1000'
    ].join('\n') + '\n';
    fs.writeFileSync(ENV_FILE, minimal, 'utf8');
    ok('.env created with generated secrets');
  }

  // Optional tools
  hr();
  info('Optional tools:');
  ['scrcpy', 'adb', 'docker', 'redis-cli'].forEach(tool => {
    const found = which(tool);
    if (found) ok(`  ${tool} found: ${found}`);
    else       warn(`  ${tool} not found (optional)`);
  });

  // Platform info
  hr();
  info(`Platform: ${process.platform} / ${os.arch()}`);
  info(`CPU cores: ${os.cpus().length}`);
  info(`RAM: ${Math.round(os.totalmem() / 1024 / 1024 / 1024)} GB`);

  hr();
  ok('Setup complete!');
  console.log(`\n  Start server:  ${c.bold}npm start${c.reset}`);
  console.log(`  Dev mode:      ${c.bold}npm run dev${c.reset}`);
  console.log(`  Health check:  ${c.bold}npm run health${c.reset}`);
  console.log(`  Docker dev:    ${c.bold}npm run docker:dev${c.reset}\n`);
}

function cmdStart() {
  info(`Starting SCROBS v${PKG.version} on port ${PORT}...`);
  process.exit(run(process.execPath, [path.join(ROOT, 'src', 'server.js')]));
}

function cmdDev() {
  const nodemon = npmBin('nodemon');
  if (!which('nodemon') && !fs.existsSync(path.join(ROOT, 'node_modules', '.bin', 'nodemon'))) {
    warn('nodemon not found — falling back to plain node (no auto-reload)');
    return cmdStart();
  }
  info('Starting SCROBS in dev mode (auto-reload)...');
  process.exit(run(nodemon, [path.join(ROOT, 'src', 'server.js')]));
}

function cmdTest(args = []) {
  info('Running test suite...');
  const jest = npmBin('jest');
  process.exit(run(jest, ['--forceExit', ...args]));
}

async function cmdHealth() {
  info(`Checking ${BASE_URL}/health ...`);
  try {
    const { status, body } = await httpGet(`${BASE_URL}/health`);
    if (status === 200) {
      ok(`Server is UP  (status: ${body.status}, uptime: ${body.uptime}s)`);
      console.log(`${c.gray}  ${BASE_URL}${c.reset}`);
    } else {
      warn(`Unexpected status ${status}`);
    }
  } catch (e) {
    err(`Server not reachable: ${e.message}`);
    console.log(`  Is the server running?  npm start`);
    process.exit(1);
  }
}

async function cmdStatus() {
  process.stdout.write(`${c.cyan}[--]${c.reset}  Probing ${BASE_URL}/health ... `);
  try {
    const { status, body } = await httpGet(`${BASE_URL}/health`, 3000);
    console.log(`${c.green}RUNNING${c.reset}`);
    console.log(`        uptime: ${body.uptime}s | version: ${body.version || PKG.version}`);
  } catch {
    console.log(`${c.red}NOT RUNNING${c.reset}`);
    process.exit(1);
  }
}

function dockerCompose(args) {
  const dc = which('docker') ? 'docker' : null;
  if (!dc) {
    err('Docker not found. Install Docker Desktop from https://www.docker.com/products/docker-desktop/');
    process.exit(1);
  }
  // Prefer `docker compose` (v2) over `docker-compose` (v1)
  const hasV2 = (() => {
    try { execSync('docker compose version', { stdio: 'ignore' }); return true; }
    catch { return false; }
  })();

  if (hasV2) {
    process.exit(run('docker', ['compose', ...args]));
  } else {
    process.exit(run('docker-compose', args));
  }
}

function cmdDockerDev() {
  if (!fs.existsSync(ENV_FILE)) {
    warn('.env not found — run setup first');
    process.exit(1);
  }
  info('Starting Docker stack (dev profile)...');
  dockerCompose(['--profile', 'dev', 'up', '--build', '-d']);
}

function cmdDockerProd() {
  if (!fs.existsSync(ENV_FILE)) {
    warn('.env not found — run setup first');
    process.exit(1);
  }
  info('Starting Docker stack (prod profile)...');
  dockerCompose(['--profile', 'prod', 'up', '--build', '-d']);
}

function cmdDockerDown() {
  info('Stopping Docker stack...');
  dockerCompose(['down']);
}

function cmdDockerLogs() {
  dockerCompose(['logs', '-f', '--tail=100']);
}

function cmdHelp() {
  console.log(`
${c.bold}SCROBS${c.reset} v${PKG.version} — Cross-platform CLI

${c.bold}Usage:${c.reset}
  node scripts/scrobs.js <command>
  npm run scrobs -- <command>

${c.bold}Commands:${c.reset}
  ${c.cyan}setup${c.reset}          Create .env, generate secrets, check prerequisites
  ${c.cyan}start${c.reset}          Start server (production mode)
  ${c.cyan}dev${c.reset}            Start server with auto-reload (nodemon)
  ${c.cyan}test${c.reset}           Run full test suite
  ${c.cyan}health${c.reset}         HTTP health check against running server
  ${c.cyan}status${c.reset}         Show if server is reachable

  ${c.cyan}docker:dev${c.reset}     Start Docker stack (dev profile)
  ${c.cyan}docker:prod${c.reset}    Start Docker stack (prod profile)
  ${c.cyan}docker:down${c.reset}    Stop Docker stack
  ${c.cyan}docker:logs${c.reset}    Tail Docker logs

  ${c.cyan}help${c.reset}           Show this help

${c.bold}Quick start:${c.reset}
  node scripts/scrobs.js setup   # first time
  node scripts/scrobs.js start   # or: npm start
`);
}

// ── Router ────────────────────────────────────────────────────────────────────
const [,, command, ...rest] = process.argv;

(async () => {
  switch (command) {
    case 'setup':       await cmdSetup(); break;
    case 'start':       cmdStart(); break;
    case 'dev':         cmdDev(); break;
    case 'test':        cmdTest(rest); break;
    case 'health':      await cmdHealth(); break;
    case 'status':      await cmdStatus(); break;
    case 'docker:dev':  cmdDockerDev(); break;
    case 'docker:prod': cmdDockerProd(); break;
    case 'docker:down': cmdDockerDown(); break;
    case 'docker:logs': cmdDockerLogs(); break;
    case 'help':
    case '--help':
    case '-h':
    case undefined:     cmdHelp(); break;
    default:
      err(`Unknown command: ${command}`);
      cmdHelp();
      process.exit(1);
  }
})();
