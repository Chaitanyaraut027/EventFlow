import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const errorObj = { code: err.code };
    if (err.details !== undefined) {
      errorObj.details = err.details;
    }
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: errorObj,
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      error: {
        code: 'VALIDATION_ERROR',
        details: err.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
        })),
      },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Resource or seat reservation conflict',
        error: { code: 'RESERVATION_CONFLICT' },
      });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({
        success: false,
        message: 'Operation violates a foreign key constraint',
        error: { code: 'FOREIGN_KEY_VIOLATION' },
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Requested resource was not found',
        error: { code: 'RESOURCE_NOT_FOUND' },
      });
    }
    if (err.code === 'P2034') {
      return res.status(409).json({
        success: false,
        message: 'Transaction conflict, please retry',
        error: { code: 'TRANSACTION_CONFLICT' },
      });
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return res.status(503).json({
      success: false,
      message: 'Database service unavailable',
      error: { code: 'DATABASE_UNAVAILABLE' },
    });
  }

  if (env.NODE_ENV !== 'test') {
    logger.error('Unhandled error', { requestId: req.requestId, error: err.message });
  }

  return res.status(500).json({
    success: false,
    message: env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message || 'Internal Server Error',
    error: { code: 'INTERNAL_ERROR' },
  });
}

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    error: { code: 'ROUTE_NOT_FOUND' },
  });
}
