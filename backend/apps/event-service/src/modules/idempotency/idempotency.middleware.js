import { AppError } from '../../utils/appError.js';

export function requireIdempotencyKey(req, res, next) {
  const key = req.headers['idempotency-key'];
  if (typeof key !== 'string' || key.trim().length === 0 || key.length > 255) {
    return next(
      new AppError('Idempotency-Key header is required (1-255 characters)', 400, 'MISSING_IDEMPOTENCY_KEY')
    );
  }
  req.idempotencyKey = key.trim();
  next();
}
