import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const UNTRUSTED_IDENTITY_HEADERS = [
  'x-user-id',
  'x-user-role',
  'x-organizer-id',
  'x-customer-id',
];

export function stripUntrustedHeaders(req, _res, next) {
  for (const header of UNTRUSTED_IDENTITY_HEADERS) {
    delete req.headers[header];
  }
  next();
}

function verifyToken(token) {
  const options = {};
  if (env.JWT_ISSUER) options.issuer = env.JWT_ISSUER;
  if (env.JWT_AUDIENCE) options.audience = env.JWT_AUDIENCE;
  return jwt.verify(token, env.JWT_SECRET, options);
}

export function authenticateJwt(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is required',
      error: { code: 'UNAUTHORIZED' },
    });
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = verifyToken(token);
    if (!payload.sub || !payload.role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token claims',
        error: { code: 'INVALID_TOKEN' },
      });
    }
    req.user = {
      id: payload.sub,
      role: payload.role,
    };
    next();
  } catch (err) {
    const isExpired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      message: isExpired ? 'Authentication token expired' : 'Invalid authentication token',
      error: { code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN' },
    });
  }
}

export function optionalJwt(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = verifyToken(token);
    if (payload.sub && payload.role) {
      req.user = {
        id: payload.sub,
        role: payload.role,
      };
    }
  } catch {
    // Optional auth ignores invalid tokens on public routes
  }
  next();
}
