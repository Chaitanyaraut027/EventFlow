import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    error: { code: 'ROUTE_NOT_FOUND' },
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    logger.error({ requestId: req.requestId, err: err.message }, 'Gateway error');
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error',
    error: { code },
  });
}
