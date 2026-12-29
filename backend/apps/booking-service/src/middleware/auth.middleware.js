import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const uuidSchema = z.string().uuid();

function extractCustomerId(req) {
  if (req.user?.id) {
    return req.user.id;
  }

  const gatewayUserId = req.headers['x-user-id'];
  if (typeof gatewayUserId === 'string' && uuidSchema.safeParse(gatewayUserId).success) {
    return gatewayUserId;
  }

  if (env.NODE_ENV !== 'production') {
    const devHeader = req.headers['x-customer-id'];
    if (typeof devHeader === 'string' && uuidSchema.safeParse(devHeader).success) {
      return devHeader;
    }
  }

  return null;
}

export function requireAuth(req, res, next) {
  const customerId = extractCustomerId(req);
  if (!customerId) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  req.auth = { customerId };
  next();
}
