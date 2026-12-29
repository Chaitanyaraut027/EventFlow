import { env } from '../config/env.js';
import { getRedisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';

export function createRateLimiter({ clientProvider = getRedisClient } = {}) {
  return async (req, res, next) => {
    const redis = clientProvider();
    if (!redis) {
      return next();
    }

    const isAuthenticated = Boolean(req.user?.id);
    const maxRequests = isAuthenticated ? env.RATE_LIMIT_MAX_AUTH : env.RATE_LIMIT_MAX_PUBLIC;
    const windowSeconds = env.RATE_LIMIT_WINDOW_SECONDS;
    const identifier = isAuthenticated ? `user:${req.user.id}` : `ip:${req.ip || 'unknown'}`;
    const key = `rl:${identifier}`;

    try {
      const current = await redis.incr(key);
      if (current === 1) {
        await redis.expire(key, windowSeconds);
      }

      const remaining = Math.max(0, maxRequests - current);
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(remaining));

      if (current > maxRequests) {
        res.setHeader('Retry-After', String(windowSeconds));
        return res.status(429).json({
          success: false,
          message: 'Too many requests, please try again later',
          error: { code: 'RATE_LIMIT_EXCEEDED' },
        });
      }

      return next();
    } catch (err) {
      logger.warn({ err: err.message, requestId: req.requestId }, 'Rate limiter degraded (Redis unavailable)');
      return next();
    }
  };
}
