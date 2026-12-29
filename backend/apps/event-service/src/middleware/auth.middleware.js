import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const uuidSchema = z.string().uuid();

/**
 * Extracts verified organizer identity from request context.
 * In production, this expects req.user (populated by API Gateway / JWT middleware).
 * In development/test, allows x-organizer-id header for local testing.
 */
function extractOrganizerId(req) {
  if (req.user?.id) {
    return req.user.id;
  }

  const gatewayUserId = req.headers['x-user-id'];
  if (typeof gatewayUserId === 'string' && uuidSchema.safeParse(gatewayUserId).success) {
    return gatewayUserId;
  }

  if (env.NODE_ENV !== 'production') {
    const devHeader = req.headers['x-organizer-id'];
    if (typeof devHeader === 'string' && uuidSchema.safeParse(devHeader).success) {
      return devHeader;
    }
  }

  return null;
}

export function requireAuth(req, res, next) {
  const organizerId = extractOrganizerId(req);
  if (!organizerId) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  req.auth = { organizerId };
  next();
}

export function optionalAuth(req, res, next) {
  const organizerId = extractOrganizerId(req);
  if (organizerId) {
    req.auth = { organizerId };
  }
  next();
}
