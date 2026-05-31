'use strict';

const { AppError } = require('../errors/AppError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { error: err.errorCode, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  console.error('Unhandled error:', err);

  const body = { error: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred' };
  // Always include stack for debugging (remove before final submission if needed)
  body.detail = err.message;
  if (process.env.NODE_ENV !== 'production') {
    body.stack = err.stack;
  }
  return res.status(500).json(body);
}

module.exports = errorHandler;
