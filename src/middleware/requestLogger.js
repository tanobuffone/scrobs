const logger = require('../utils/logger');

const requestLogger = (req, res, next) => {
  const start = Date.now();
  const { method, url, headers } = req;
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    
    logger.info(`${method} ${url} ${statusCode} - ${duration}ms`);
    logger.debug(`Headers: ${JSON.stringify(headers)}`);
  });
  
  next();
};

module.exports = {
  requestLogger
};