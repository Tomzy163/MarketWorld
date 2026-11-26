import { logger } from '../config/logger.js';

export function errorHandler(error, request, response, _next) {
  const candidateStatus = Number(error.statusCode ?? error.status);
  const statusCode = Number.isInteger(candidateStatus) && candidateStatus >= 400 && candidateStatus <= 599
    ? candidateStatus
    : 500;
  let code = error.code || 'REQUEST_FAILED';
  if (statusCode >= 500 && (!error.isOperational || typeof error.code !== 'string')) {
    code = 'INTERNAL_SERVER_ERROR';
  }
  const message = statusCode >= 500 ? 'An unexpected error occurred.' : error.message || 'Request failed.';

  if (statusCode >= 500) {
    logger.error({ err: error, requestId: request.id }, 'Unhandled request error');
  } else {
    logger.warn({ err: error, requestId: request.id }, 'Request failed');
  }

  response.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
    requestId: request.id,
  });
}
