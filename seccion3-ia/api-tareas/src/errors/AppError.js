'use strict';

class AppError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

const VALIDATION_ERROR = 'VALIDATION_ERROR';
const NOT_FOUND = 'NOT_FOUND';
const INVALID_TRANSITION = 'INVALID_TRANSITION';
const MISSING_PARAMETER = 'MISSING_PARAMETER';

module.exports = { AppError, VALIDATION_ERROR, NOT_FOUND, INVALID_TRANSITION, MISSING_PARAMETER };
