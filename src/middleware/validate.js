'use strict';
const { ValidationError } = require('../errors');

/**
 * Returns an Express middleware that validates req.body against a Joi schema.
 * Throws ValidationError (400) with structured details on failure.
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], {
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    const details = error.details.map(d => ({
      field: d.path.join('.'),
      message: d.message.replace(/['"]/g, '')
    }));
    return next(new ValidationError('Request validation failed', details));
  }

  req[target] = value; // replace with sanitized/converted value
  next();
};

module.exports = { validate };
