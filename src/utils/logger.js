require('dotenv').config();
const { createLogger, format, transports } = require('winston');
const path = require('path');

const { combine, timestamp, errors, json, colorize, printf, splat } = format;

const isDev = process.env.NODE_ENV !== 'production';

const consoleFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level}]: ${stack || message}${metaStr}`;
});

const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    errors({ stack: true }),
    splat(),
    json()
  ),
  defaultMeta: { service: 'scrobs' },
  transports: [
    new transports.Console({
      format: isDev
        ? combine(colorize(), timestamp({ format: 'HH:mm:ss' }), errors({ stack: true }), consoleFormat)
        : combine(json())
    })
  ],
  exitOnError: false
});

// Add file transport in production if LOG_FILE_PATH is set
if (!isDev && process.env.LOG_FILE_PATH) {
  const logDir = path.dirname(process.env.LOG_FILE_PATH);
  logger.add(new transports.File({
    filename: process.env.LOG_FILE_PATH,
    maxsize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
    tailable: true
  }));
  logger.add(new transports.File({
    filename: path.join(logDir, 'error.log'),
    level: 'error',
    maxsize: 10 * 1024 * 1024,
    maxFiles: 3
  }));
}

// Express request logger middleware
logger.requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    logger[level]('HTTP request', {
      method: req.method,
      url: req.originalUrl || req.url,
      status: res.statusCode,
      duration_ms: duration,
      ip: req.ip || req.connection?.remoteAddress,
      user_agent: req.headers['user-agent']
    });
  });
  next();
};

module.exports = logger;
